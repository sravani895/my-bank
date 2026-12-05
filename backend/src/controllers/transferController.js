const { Customer } = require('../models/Customer')

async function completeFundTransfer(req, res, next) {
  try {
    const {
      sourceAccountNumber,
      destinationAccountNumber,
      amount,
      remarks,
      otp,
    } = req.body || {}

    const trimmedOtp = String(otp || '').trim()
    if (!trimmedOtp) {
      return res.status(400).json({
        message: 'Please enter the OTP sent to your email.',
      })
    }

    const numericAmount = Math.round(Number(amount) * 100) / 100
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: 'Transfer amount must be greater than zero.',
      })
    }

    const trimmedRemarks = String(remarks || '').trim()
    if (!trimmedRemarks || trimmedRemarks.length > 120) {
      return res.status(400).json({
        message: 'Comments / Remarks are required and must be 120 characters or fewer.',
      })
    }

    const customer = req.customer
    const sourceAccount = (customer.accounts || []).find(
      (acc) => acc.accountNumber === sourceAccountNumber
    )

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

    const beneficiary = (sourceAccount.beneficiaries || []).find(
      (item) => item.destinationAccountNumber === destinationAccountNumber
    )

    if (!beneficiary) {
      return res.status(404).json({
        message: 'Selected beneficiary was not found for this account.',
      })
    }

    const today = new Date().toISOString().slice(0, 10)
    const txId = `TXN${Math.floor(10000 + Math.random() * 90000)}`

    sourceAccount.availableBalance =
      Math.round((sourceAccount.availableBalance - numericAmount) * 100) / 100

    sourceAccount.transactions.unshift({
      id: txId,
      accountNumber: sourceAccount.accountNumber,
      amount: numericAmount,
      remarks: `To ${beneficiary.beneficiaryName} - ${trimmedRemarks}`,
      transactionDate: today,
      transactionType: 'DR',
    })

    await customer.save()

    let updatedBeneficiaryBalance = null
    const recipientCustomer = await Customer.findOne({
      'accounts.accountNumber': destinationAccountNumber,
    })

    if (recipientCustomer) {
      const recipientAccount = (recipientCustomer.accounts || []).find(
        (acc) => acc.accountNumber === destinationAccountNumber
      )

      if (recipientAccount && recipientAccount.status === 'Active') {
        recipientAccount.availableBalance =
          Math.round((recipientAccount.availableBalance + numericAmount) * 100) /
          100
        recipientAccount.transactions.unshift({
          id: `${txId}C`,
          accountNumber: recipientAccount.accountNumber,
          amount: numericAmount,
          remarks: `From ${sourceAccount.accountHolderName} - ${trimmedRemarks}`,
          transactionDate: today,
          transactionType: 'CR',
        })
        await recipientCustomer.save()
        updatedBeneficiaryBalance = recipientAccount.availableBalance
      }
    }

    const safeCustomer =
      typeof customer.toSafeObject === 'function'
        ? customer.toSafeObject()
        : customer

    const plainBeneficiary =
      typeof beneficiary.toObject === 'function'
        ? beneficiary.toObject()
        : { ...beneficiary }

    return res.status(200).json({
      transactionId: txId,
      transactionDate: today,
      sourceAccountNumber: sourceAccount.accountNumber,
      sourceAccountType: sourceAccount.accountType,
      beneficiary: plainBeneficiary,
      amount: numericAmount,
      currency: sourceAccount.currency || 'INR',
      remarks: trimmedRemarks,
      updatedSourceBalance: sourceAccount.availableBalance,
      updatedBeneficiaryBalance,
      updatedCustomer: safeCustomer,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { completeFundTransfer }
