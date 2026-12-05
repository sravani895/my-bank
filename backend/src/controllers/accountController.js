const bcrypt = require('bcryptjs')
const { Customer } = require('../models/Customer')
const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { Beneficiary } = require('../models/Beneficiary')
const { UpcomingTransaction } = require('../models/UpcomingTransaction')
const {
  getHydratedAccounts,
  toPlainAccount,
} = require('../utils/customerHydrator')
const { getPersonalizedProducts } = require('../utils/personalization')
const { logUserAction } = require('../utils/auditLogger')
const { assertDestinationAccountActive } = require('../utils/accountStatus')
const { verifyAndConsumeOtp } = require('../utils/otpVerification')

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/

function validateBankAndIfsc({ bankName, ifscCode }) {
  const resolvedBank = String(bankName || 'MyBank').trim()
  const normalizedIfsc = String(ifscCode || '').trim().toUpperCase()

  if (!resolvedBank) {
    return { error: 'Bank name is required.' }
  }

  if (resolvedBank.toLowerCase() !== 'mybank') {
    if (!normalizedIfsc || !IFSC_PATTERN.test(normalizedIfsc)) {
      return {
        error:
          'A valid 11-character IFSC code is required for other bank beneficiaries (e.g. HDFC0001234).',
      }
    }
  } else if (normalizedIfsc && !IFSC_PATTERN.test(normalizedIfsc)) {
    return {
      error:
        'IFSC code must be 11 characters (e.g. MYBK0001042).',
    }
  }

  return {
    bankName: resolvedBank,
    ifscCode: normalizedIfsc,
  }
}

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
    ifscCode: beneficiary.ifscCode || '',
  }
}

function formatUpcoming(item) {
  return {
    id: item.id,
    accountNumber: item.accountNumber,
    title: item.title,
    category: item.category,
    amount: item.amount,
    dueDate: item.dueDate,
    transactionType: item.transactionType,
  }
}

function buildDateFilter(from, to) {
  const fromStr = String(from || '').trim()
  const toStr = String(to || '').trim()
  if (!fromStr && !toStr) return null

  const filter = {}
  if (fromStr) filter.$gte = fromStr
  if (toStr) filter.$lte = toStr
  return filter
}

async function findCustomerAccount(customerId, accountNumber) {
  return Account.findOne({ customerId, accountNumber })
}

async function getAccountSummary(req, res, next) {
  try {
    const customerId = req.customer.customerId
    const persona = req.customer.persona || 'Standard'

    const dateRange = buildDateFilter(req.query?.from, req.query?.to)
    const txQuery = { customerId }
    if (dateRange) {
      txQuery.transactionDate = dateRange
    }

    const [hydratedAccounts, upcomingItems, recentTransactions] =
      await Promise.all([
        getHydratedAccounts(customerId, req.accounts),
        UpcomingTransaction.find({ customerId }).sort({ dueDate: 1 }).limit(5),
        Transaction.find(txQuery)
          .sort({ transactionDate: -1, createdAt: -1 })
          .limit(10),
      ])

    await logUserAction({
      customerId,
      action: 'VIEW_ACCOUNT_SUMMARY',
      resource: 'accounts/summary',
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      customerId,
      fullName: req.customer.fullName,
      email: req.customer.email,
      status: req.customer.status,
      persona,
      accounts: hydratedAccounts,
      upcomingTransactions: (upcomingItems || []).map(formatUpcoming),
      recentTransactions: (recentTransactions || []).map(formatTransaction),
      personalizedProducts: getPersonalizedProducts(persona),
    })
  } catch (error) {
    return next(error)
  }
}

async function getCustomerTransactions(req, res, next) {
  try {
    const customerId = req.customer.customerId
    const accountNumber = String(req.query?.accountNumber || '').trim()
    const parsedLimit = Number(req.query?.limit)
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 50)
        : 20

    const txQuery = { customerId }
    if (accountNumber) {
      txQuery.accountNumber = accountNumber
    }

    const dateRange = buildDateFilter(req.query?.from, req.query?.to)
    if (dateRange) {
      txQuery.transactionDate = dateRange
    }

    const transactions = await Transaction.find(txQuery)
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(limit)

    await logUserAction({
      customerId,
      action: 'VIEW_TRANSACTIONS',
      resource: 'accounts/transactions',
      status: 'SUCCESS',
      req,
      details: dateRange
        ? `Date range ${req.query?.from || '*'} to ${req.query?.to || '*'}`
        : '',
    })

    return res.status(200).json({
      customerId,
      transactions: (transactions || []).map(formatTransaction),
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

    const txQuery = { accountNumber }
    const dateRange = buildDateFilter(req.query?.from, req.query?.to)
    if (dateRange) {
      txQuery.transactionDate = dateRange
    }

    const [transactions, beneficiaries] = await Promise.all([
      Transaction.find(txQuery)
        .sort({ transactionDate: -1, createdAt: -1 })
        .limit(10),
      Beneficiary.find({ accountNumber }),
    ])

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'VIEW_ACCOUNT_DETAILS',
      resource: `accounts/${accountNumber}`,
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      ...toPlainAccount(matchedAccount),
      transactions: (transactions || []).map(formatTransaction),
      beneficiaries: (beneficiaries || []).map(formatBeneficiary),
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

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'VIEW_BENEFICIARIES',
      resource: `accounts/${accountNumber}/beneficiaries`,
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      accountType: matchedAccount.accountType,
      accountHolderName: matchedAccount.accountHolderName,
      beneficiaries: (beneficiaries || []).map(formatBeneficiary),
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

    const txQuery = { accountNumber }
    const dateRange = buildDateFilter(req.query?.from, req.query?.to)
    if (dateRange) {
      txQuery.transactionDate = dateRange
    }

    const transactions = await Transaction.find(txQuery)
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(limit)

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'VIEW_TRANSACTIONS',
      resource: `accounts/${accountNumber}/transactions`,
      status: 'SUCCESS',
      req,
      details: dateRange
        ? `Date range ${req.query?.from || '*'} to ${req.query?.to || '*'}`
        : '',
    })

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      accountType: matchedAccount.accountType,
      transactions: (transactions || []).map(formatTransaction),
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
    const bankCheck = validateBankAndIfsc({
      bankName: req.body?.bankName || 'MyBank',
      ifscCode: req.body?.ifscCode,
    })

    if (!beneficiaryName || !destinationAccountNumber) {
      return res.status(400).json({
        message: 'Beneficiary name and destination account number are required.',
      })
    }

    if (bankCheck.error) {
      return res.status(400).json({
        message: bankCheck.error,
      })
    }

    if (destinationAccountNumber === matchedAccount.accountNumber) {
      return res.status(400).json({
        message: 'Source and destination account numbers cannot be the same.',
      })
    }

    const inactiveTargetError = await assertDestinationAccountActive(
      destinationAccountNumber
    )
    if (inactiveTargetError) {
      await logUserAction({
        customerId: req.customer.customerId,
        action: 'ADD_BENEFICIARY',
        resource: `accounts/${accountNumber}/beneficiaries`,
        status: 'DENIED',
        req,
        details: `Blocked inactive destination account ${destinationAccountNumber}`,
      })
      return res.status(inactiveTargetError.statusCode).json({
        code: inactiveTargetError.code,
        message: inactiveTargetError.message,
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

    const otpError = await verifyAndConsumeOtp({
      email: req.customer.email,
      otp: req.body?.otp,
      transactionRef: req.body?.transactionRef,
    })
    if (otpError) {
      return res.status(otpError.statusCode).json({
        message: otpError.message,
      })
    }

    const created = await Beneficiary.create({
      id: `BEN${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`,
      customerId: req.customer.customerId,
      accountNumber,
      destinationAccountNumber,
      beneficiaryName,
      bankName: bankCheck.bankName,
      ifscCode: bankCheck.ifscCode,
    })

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'ADD_BENEFICIARY',
      resource: `accounts/${accountNumber}/beneficiaries`,
      status: 'SUCCESS',
      req,
      details: `Added ${beneficiaryName} (${destinationAccountNumber})`,
    })

    const allBeneficiaries = await Beneficiary.find({ accountNumber })

    return res.status(201).json({
      accountNumber: matchedAccount.accountNumber,
      beneficiary: formatBeneficiary(created),
      beneficiaries: (allBeneficiaries || []).map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

async function updateBeneficiary(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const beneficiaryId = req.params.beneficiaryId || ''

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
        message: 'Cannot edit beneficiaries for an inactive account.',
      })
    }

    const beneficiary = await Beneficiary.findOne({
      accountNumber,
      id: beneficiaryId,
    })

    if (!beneficiary) {
      return res.status(404).json({
        message: 'Beneficiary could not be found for this account.',
      })
    }

    const beneficiaryName = String(
      req.body?.beneficiaryName ?? beneficiary.beneficiaryName
    ).trim()
    const destinationAccountNumber = String(
      req.body?.destinationAccountNumber ?? beneficiary.destinationAccountNumber
    ).trim()
    const bankCheck = validateBankAndIfsc({
      bankName: req.body?.bankName ?? beneficiary.bankName ?? 'MyBank',
      ifscCode:
        req.body?.ifscCode !== undefined
          ? req.body.ifscCode
          : beneficiary.ifscCode,
    })

    if (!beneficiaryName || !destinationAccountNumber) {
      return res.status(400).json({
        message: 'Beneficiary name and destination account number are required.',
      })
    }

    if (bankCheck.error) {
      return res.status(400).json({
        message: bankCheck.error,
      })
    }

    if (destinationAccountNumber === matchedAccount.accountNumber) {
      return res.status(400).json({
        message: 'Source and destination account numbers cannot be the same.',
      })
    }

    const password = String(req.body?.password ?? '')
    if (!password) {
      return res.status(400).json({
        message: 'Profile password is required to update a beneficiary.',
      })
    }

    const customerWithPassword = await Customer.findOne({
      customerId: req.customer.customerId,
    }).select('+passwordHash')

    if (
      !customerWithPassword ||
      !customerWithPassword.passwordHash ||
      !(await bcrypt.compare(password, customerWithPassword.passwordHash))
    ) {
      await logUserAction({
        customerId: req.customer.customerId,
        action: 'UPDATE_BENEFICIARY',
        resource: `accounts/${accountNumber}/beneficiaries/${beneficiaryId}`,
        status: 'DENIED',
        req,
        details: 'Invalid profile password',
      })
      return res.status(403).json({
        code: 'INVALID_PROFILE_PASSWORD',
        message: 'Invalid profile password. Please try again.',
      })
    }

    const inactiveTargetError = await assertDestinationAccountActive(
      destinationAccountNumber
    )
    if (inactiveTargetError) {
      await logUserAction({
        customerId: req.customer.customerId,
        action: 'UPDATE_BENEFICIARY',
        resource: `accounts/${accountNumber}/beneficiaries/${beneficiaryId}`,
        status: 'DENIED',
        req,
        details: `Blocked inactive destination account ${destinationAccountNumber}`,
      })
      return res.status(inactiveTargetError.statusCode).json({
        code: inactiveTargetError.code,
        message: inactiveTargetError.message,
      })
    }

    if (destinationAccountNumber !== beneficiary.destinationAccountNumber) {
      const duplicate = await Beneficiary.findOne({
        accountNumber,
        destinationAccountNumber,
      })
      if (duplicate && duplicate.id !== beneficiary.id) {
        return res.status(409).json({
          message: 'Another beneficiary already uses this destination account.',
        })
      }
    }

    beneficiary.beneficiaryName = beneficiaryName
    beneficiary.destinationAccountNumber = destinationAccountNumber
    beneficiary.bankName = bankCheck.bankName
    beneficiary.ifscCode = bankCheck.ifscCode
    await beneficiary.save()

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'UPDATE_BENEFICIARY',
      resource: `accounts/${accountNumber}/beneficiaries/${beneficiaryId}`,
      status: 'SUCCESS',
      req,
      details: `Updated ${beneficiaryName} (${destinationAccountNumber})`,
    })

    const allBeneficiaries = await Beneficiary.find({ accountNumber })

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      beneficiary: formatBeneficiary(beneficiary),
      beneficiaries: (allBeneficiaries || []).map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

async function deleteBeneficiary(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const beneficiaryId = req.params.beneficiaryId || ''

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
        message: 'Cannot delete beneficiaries for an inactive account.',
      })
    }

    const deleted = await Beneficiary.findOneAndDelete({
      accountNumber,
      id: beneficiaryId,
    })

    if (!deleted) {
      return res.status(404).json({
        message: 'Beneficiary could not be found for this account.',
      })
    }

    await logUserAction({
      customerId: req.customer.customerId,
      action: 'DELETE_BENEFICIARY',
      resource: `accounts/${accountNumber}/beneficiaries/${beneficiaryId}`,
      status: 'SUCCESS',
      req,
      details: `Deleted ${deleted.beneficiaryName} (${deleted.destinationAccountNumber})`,
    })

    const allBeneficiaries = await Beneficiary.find({ accountNumber })

    return res.status(200).json({
      accountNumber: matchedAccount.accountNumber,
      deletedId: beneficiaryId,
      beneficiaries: (allBeneficiaries || []).map(formatBeneficiary),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  getAccountSummary,
  getCustomerTransactions,
  getAccountDetails,
  getBeneficiaries,
  getAccountTransactions,
  addBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
}
