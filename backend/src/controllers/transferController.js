const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { Beneficiary } = require('../models/Beneficiary')
const { OtpChallenge } = require('../models/OtpChallenge')
const { Transfer } = require('../models/Transfer')
const {
  getHydratedAccounts,
  toSafeCustomerProfile,
} = require('../utils/customerHydrator')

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

    const numericAmount = Math.round(Number(amount) * 100) / 100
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

    if (transactionRef) {
      const challenge = await OtpChallenge.findOne({
        transactionRef: String(transactionRef).trim(),
        email: customer.email,
      })

      if (!challenge || challenge.used) {
        return res.status(400).json({
          message: 'OTP challenge not found or already used.',
        })
      }

      if (Date.now() > new Date(challenge.expiresAt).getTime()) {
        return res.status(400).json({
          message: 'OTP has expired. Please request a new OTP.',
        })
      }

      if (challenge.otp !== trimmedOtp) {
        return res.status(400).json({
          message: 'Invalid OTP. The entered OTP does not match this transaction.',
        })
      }

      challenge.used = true
      await challenge.save()
    }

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
    const recipientAccount = await Account.findOne({
      accountNumber: destinationAccountNumber,
    })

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

    return res.status(200).json({
      customerId: req.customer.customerId,
      transfers,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { completeFundTransfer, getTransferHistory }
