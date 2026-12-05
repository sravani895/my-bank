const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { Beneficiary } = require('../models/Beneficiary')
const {
  getHydratedAccounts,
  toPlainAccount,
} = require('../utils/customerHydrator')

function formatTransaction(tx) {
  return {
    id: tx.id,
    accountNumber: tx.accountNumber,
    amount: tx.amount,
    remarks: tx.remarks,
    transactionDate: tx.transactionDate,
    transactionType: tx.transactionType,
  }
}

function formatBeneficiary(beneficiary) {
  return {
    id: beneficiary.id,
    destinationAccountNumber: beneficiary.destinationAccountNumber,
    beneficiaryName: beneficiary.beneficiaryName,
    bankName: beneficiary.bankName,
  }
}

async function findCustomerAccount(customerId, accountNumber) {
  return Account.findOne({ customerId, accountNumber })
}

async function getAccountSummary(req, res, next) {
  try {
    const hydratedAccounts = await getHydratedAccounts(
      req.customer.customerId,
      req.accounts
    )

    return res.status(200).json({
      customerId: req.customer.customerId,
      fullName: req.customer.fullName,
      email: req.customer.email,
      status: req.customer.status,
      accounts: hydratedAccounts,
    })
  } catch (error) {
    return next(error)
  }
}

async function getAccountDetails(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = await findCustomerAccount(
      req.customer.customerId,
      accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    const [transactions, beneficiaries] = await Promise.all([
      Transaction.find({ accountNumber })
        .sort({ transactionDate: -1, createdAt: -1 })
        .limit(10),
      Beneficiary.find({ accountNumber }),
    ])

    return res.status(200).json({
      ...toPlainAccount(matchedAccount),
      transactions: transactions.map(formatTransaction),
      beneficiaries: beneficiaries.map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

async function getBeneficiaries(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = await findCustomerAccount(
      req.customer.customerId,
      accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    const beneficiaries = await Beneficiary.find({ accountNumber })

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      accountType: matchedAccount.accountType,
      accountHolderName: matchedAccount.accountHolderName,
      beneficiaries: beneficiaries.map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

async function getAccountTransactions(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = await findCustomerAccount(
      req.customer.customerId,
      accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    const parsedLimit = Number(req.query?.limit)
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 50)
        : 10

    const transactions = await Transaction.find({ accountNumber })
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(limit)

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      accountType: matchedAccount.accountType,
      transactions: transactions.map(formatTransaction),
    })
  } catch (error) {
    return next(error)
  }
}

async function addBeneficiary(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = await findCustomerAccount(
      req.customer.customerId,
      accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    if (matchedAccount.status !== 'Active') {
      return res.status(403).json({
        code: 'ACCOUNT_INACTIVE',
        message: 'Cannot add beneficiaries to an inactive account.',
      })
    }

    const beneficiaryName = String(req.body?.beneficiaryName || '').trim()
    const destinationAccountNumber = String(
      req.body?.destinationAccountNumber || ''
    ).trim()
    const bankName = String(req.body?.bankName || 'MyBank').trim()

    if (!beneficiaryName || !destinationAccountNumber) {
      return res.status(400).json({
        message: 'Beneficiary name and destination account number are required.',
      })
    }

    if (destinationAccountNumber === matchedAccount.accountNumber) {
      return res.status(400).json({
        message: 'Source and destination account numbers cannot be the same.',
      })
    }

    const existing = await Beneficiary.findOne({
      accountNumber,
      destinationAccountNumber,
    })
    if (existing) {
      return res.status(409).json({
        message: 'This beneficiary account is already registered.',
      })
    }

    const created = await Beneficiary.create({
      id: `BEN${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
      customerId: req.customer.customerId,
      accountNumber,
      destinationAccountNumber,
      beneficiaryName,
      bankName: bankName || 'MyBank',
    })

    const allBeneficiaries = await Beneficiary.find({ accountNumber })

    return res.status(201).json({
      accountNumber: matchedAccount.accountNumber,
      beneficiary: formatBeneficiary(created),
      beneficiaries: allBeneficiaries.map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  getAccountSummary,
  getAccountDetails,
  getBeneficiaries,
  getAccountTransactions,
  addBeneficiary,
}
