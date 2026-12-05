const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { Beneficiary } = require('../models/Beneficiary')
const { Transfer } = require('../models/Transfer')
const {
  getHydratedAccounts,
  toSafeCustomerProfile,
} = require('../utils/customerHydrator')
const { logUserAction } = require('../utils/auditLogger')
const { assertDestinationAccountActive } = require('../utils/accountStatus')
const { verifyAndConsumeOtp } = require('../utils/otpVerification')

async function completeFundTransfer(req, res, next) {
  try {
    const {
      sourceAccountNumber,
      destinationAccountNumber,
      amount,
      remarks,
      otp,
      transactionRef,
    } = req.body || {}

    const trimmedOtp = String(otp || '').trim()
    if (!trimmedOtp) {
      return res.status(400).json({
        message: 'Please enter the OTP sent to your email.',
      })
    }

    if (sourceAccountNumber === destinationAccountNumber) {
      return res.status(400).json({
        message: 'Source and destination accounts cannot be the same.',
      })
    }

    const normalizedAmountRaw =
      typeof amount === 'string' ? amount.replace(/,/g, '').trim() : amount
    const numericAmount = Math.round(Number(normalizedAmountRaw) * 100) / 100
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: 'Transfer amount must be greater than zero.',
      })
    }

    const trimmedRemarks = String(remarks || '').trim()
    if (!trimmedRemarks || trimmedRemarks.length > 120) {
      return res.status(400).json({
        message:
          'Comments / Remarks are required and must be 120 characters or fewer.',
      })
    }

    const customer = req.customer
    const sourceAccount = await Account.findOne({
      customerId: customer.customerId,
      accountNumber: sourceAccountNumber,
    })

    if (!sourceAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    if (sourceAccount.status !== 'Active') {
      await logUserAction({
        customerId: customer.customerId,
        action: 'FUND_TRANSFER',
        resource: `transfers/${sourceAccountNumber}`,
        status: 'DENIED',
        req,
        details: 'Source account is inactive',
      })
      return res.status(403).json({
        code: 'ACCOUNT_INACTIVE',
        message:
          'Selected source account is inactive and cannot initiate fund transfers.',
      })
    }

    if (sourceAccount.availableBalance < numericAmount) {
      return res.status(400).json({
        message: 'Insufficient available balance for this transfer.',
      })
    }

    const beneficiary = await Beneficiary.findOne({
      accountNumber: sourceAccountNumber,
      destinationAccountNumber,
    })

    if (!beneficiary) {
      return res.status(404).json({
        message: 'Selected beneficiary was not found for this account.',
      })
    }

    const inactiveTargetError = await assertDestinationAccountActive(
      destinationAccountNumber,
      'transfer'
    )
    if (inactiveTargetError) {
      await logUserAction({
        customerId: customer.customerId,
        action: 'FUND_TRANSFER',
        resource: `transfers/${sourceAccountNumber}`,
        status: 'DENIED',
        req,
        details: `Destination account ${destinationAccountNumber} is inactive`,
      })
      return res.status(inactiveTargetError.statusCode).json({
        code: inactiveTargetError.code,
        message: inactiveTargetError.message,
      })
    }

    const otpError = await verifyAndConsumeOtp({
      email: customer.email,
      otp: trimmedOtp,
      transactionRef,
    })
    if (otpError) {
      return res.status(otpError.statusCode).json({
        message: otpError.message,
      })
    }

    const recipientAccount = await Account.findOne({
      accountNumber: destinationAccountNumber,
    })

    const today = new Date().toISOString().slice(0, 10)
    const txId = `TXN${Math.floor(10000 + Math.random() * 90000)}`

    sourceAccount.availableBalance =
      Math.round((sourceAccount.availableBalance - numericAmount) * 100) / 100
    await sourceAccount.save()

    await Transaction.create({
      id: txId,
      customerId: customer.customerId,
      accountNumber: sourceAccount.accountNumber,
      amount: numericAmount,
      remarks: `To ${beneficiary.beneficiaryName} - ${trimmedRemarks}`,
      transactionDate: today,
      transactionType: 'DR',
    })

    let updatedBeneficiaryBalance = null

    if (recipientAccount && recipientAccount.status === 'Active') {
      recipientAccount.availableBalance =
        Math.round((recipientAccount.availableBalance + numericAmount) * 100) /
        100
      await recipientAccount.save()

      await Transaction.create({
        id: `${txId}C`,
        customerId: recipientAccount.customerId,
        accountNumber: recipientAccount.accountNumber,
        amount: numericAmount,
        remarks: `From ${sourceAccount.accountHolderName} - ${trimmedRemarks}`,
        transactionDate: today,
        transactionType: 'CR',
      })

      updatedBeneficiaryBalance = recipientAccount.availableBalance
    }

    await Transfer.create({
      transactionId: txId,
      customerId: customer.customerId,
      sourceAccountNumber: sourceAccount.accountNumber,
      sourceAccountType: sourceAccount.accountType,
      destinationAccountNumber: beneficiary.destinationAccountNumber,
      beneficiaryName: beneficiary.beneficiaryName,
      bankName: beneficiary.bankName || 'MyBank',
      amount: numericAmount,
      currency: sourceAccount.currency || 'INR',
      remarks: trimmedRemarks,
      transactionDate: today,
      updatedSourceBalance: sourceAccount.availableBalance,
      updatedBeneficiaryBalance,
    })

    const hydratedAccounts = await getHydratedAccounts(customer.customerId)

    await logUserAction({
      customerId: customer.customerId,
      action: 'FUND_TRANSFER',
      resource: `transfers/${txId}`,
      status: 'SUCCESS',
      req,
      details: `${numericAmount} INR from ${sourceAccount.accountNumber} to ${beneficiary.destinationAccountNumber}`,
    })

    return res.status(200).json({
      transactionId: txId,
      transactionDate: today,
      sourceAccountNumber: sourceAccount.accountNumber,
      sourceAccountType: sourceAccount.accountType,
      beneficiary: {
        id: beneficiary.id,
        destinationAccountNumber: beneficiary.destinationAccountNumber,
        beneficiaryName: beneficiary.beneficiaryName,
        bankName: beneficiary.bankName,
      },
      amount: numericAmount,
      currency: sourceAccount.currency || 'INR',
      remarks: trimmedRemarks,
      updatedSourceBalance: sourceAccount.availableBalance,
      updatedBeneficiaryBalance,
      updatedCustomer: toSafeCustomerProfile(customer, hydratedAccounts),
    })
  } catch (error) {
    return next(error)
  }
}

async function getTransferHistory(req, res, next) {
  try {
    const transfers = await Transfer.find({
      customerId: req.customer.customerId,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'VIEW_TRANSFER_HISTORY',
      resource: 'transfers',
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      customerId: req.customer.customerId,
      transfers,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { completeFundTransfer, getTransferHistory }
