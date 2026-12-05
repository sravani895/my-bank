const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { Customer } = require('../models/Customer')
const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { getInactiveAccountResponse } = require('../utils/accountStatus')
const {
  getHydratedAccounts,
  toSafeCustomerProfile,
} = require('../utils/customerHydrator')
const { logUserAction } = require('../utils/auditLogger')

const CUSTOMER_ID_PATTERN = /^[A-Za-z0-9_-]{4,20}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_PERSONAS = ['Salaried', 'Business', 'Student', 'Senior', 'Standard']
const VALID_ACCOUNT_TYPES = ['Savings', 'Current']

async function generateUniqueAccountNumber() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const part2 = String(Math.floor(1000 + Math.random() * 9000))
    const part3 = String(Math.floor(1000 + Math.random() * 9000))
    const candidate = `4092 ${part2} ${part3}`
    const exists = await Account.findOne({ accountNumber: candidate })
    if (!exists) return candidate
  }
  return `4092 ${Date.now().toString().slice(-8, -4)} ${Date.now().toString().slice(-4)}`
}

async function registerCustomer(req, res, next) {
  try {
    const rawCustomerId = String(req.body?.customerId || '').trim()
    const fullName = String(req.body?.fullName || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    const accountType = VALID_ACCOUNT_TYPES.includes(req.body?.accountType)
      ? req.body.accountType
      : 'Savings'
    const persona = VALID_PERSONAS.includes(req.body?.persona)
      ? req.body.persona
      : 'Standard'
    const consentAccepted = req.body?.consentAccepted === true

    if (!rawCustomerId || !CUSTOMER_ID_PATTERN.test(rawCustomerId)) {
      return res.status(400).json({
        message: 'Customer ID must be 4-20 alphanumeric characters.',
      })
    }

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({
        message: 'Full name is required (at least 2 characters).',
      })
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: 'A valid email address is required.',
      })
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters.',
      })
    }

    if (!consentAccepted) {
      return res.status(400).json({
        message:
          'You must accept the data usage and privacy policy consent to register.',
      })
    }

    const normalizedCustomerId = rawCustomerId.toUpperCase()
    const existingById = await Customer.findOne({
      customerId: normalizedCustomerId,
    })
    if (existingById) {
      return res.status(409).json({
        message: 'Customer ID is already registered. Please sign in instead.',
      })
    }

    const existingByEmail = await Customer.findOne({ email })
    if (existingByEmail) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
      })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      return res.status(500).json({
        message: 'Server authentication configuration is missing.',
      })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const customer = await Customer.create({
      customerId: normalizedCustomerId,
      passwordHash,
      fullName,
      email,
      status: 'Active',
      persona,
      consentAccepted: true,
      consentAcceptedAt: new Date(),
    })

    const accountNumber = await generateUniqueAccountNumber()
    const today = new Date().toISOString().slice(0, 10)

    const account = await Account.create({
      customerId: normalizedCustomerId,
      accountNumber,
      accountHolderName: fullName,
      accountType,
      availableBalance: 25000,
      currency: 'INR',
      accountCreationDate: today,
      branch: 'Digital Banking Branch',
      ifscCode: 'MYBK0001001',
      status: 'Active',
    })

    await Transaction.create({
      id: `TXN${Math.floor(10000 + Math.random() * 90000)}`,
      customerId: normalizedCustomerId,
      accountNumber,
      amount: 25000,
      remarks: 'Welcome Opening Deposit',
      transactionDate: today,
      transactionType: 'CR',
    })

    const token = jwt.sign(
      {
        customerId: customer.customerId,
        status: customer.status,
      },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    )

    await logUserAction({
      customerId: customer.customerId,
      action: 'REGISTER_CUSTOMER',
      resource: 'customers',
      status: 'SUCCESS',
      req,
      details: `Registered ${accountType} account with persona ${persona} and data consent accepted`,
    })

    const hydratedAccounts = await getHydratedAccounts(customer.customerId, [
      account,
    ])

    return res.status(201).json({
      token,
      customer: toSafeCustomerProfile(customer, hydratedAccounts),
    })
  } catch (error) {
    return next(error)
  }
}

async function verifyCustomerId(req, res, next) {
  try {
    const rawCustomerId = String(req.body?.customerId || '').trim()

    if (!rawCustomerId || !CUSTOMER_ID_PATTERN.test(rawCustomerId)) {
      return res.status(400).json({
        message: 'Customer ID must be 4-20 alphanumeric characters.',
      })
    }

    const normalizedCustomerId = rawCustomerId.toUpperCase()
    const customer = await Customer.findOne({
      customerId: normalizedCustomerId,
    })

    if (!customer) {
      await logUserAction({
        customerId: normalizedCustomerId,
        action: 'VERIFY_CUSTOMER_FAILED',
        resource: 'auth',
        status: 'DENIED',
        req,
        details: 'Customer ID not found',
      })
      return res.status(404).json({
        message: 'Invalid Customer ID. No customer account found.',
      })
    }

    const accounts = await Account.find({ customerId: customer.customerId })
    const inactiveError = getInactiveAccountResponse(customer, accounts)
    if (inactiveError) {
      await logUserAction({
        customerId: customer.customerId,
        action: 'VERIFY_CUSTOMER_DENIED_INACTIVE',
        resource: 'auth',
        status: 'DENIED',
        req,
        details: inactiveError.code,
      })
      return res.status(inactiveError.statusCode).json({
        code: inactiveError.code,
        message: inactiveError.message,
      })
    }

    await logUserAction({
      customerId: customer.customerId,
      action: 'VERIFY_CUSTOMER_SUCCESS',
      resource: 'auth',
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      verified: true,
      customerId: customer.customerId,
    })
  } catch (error) {
    return next(error)
  }
}

async function loginCustomer(req, res, next) {
  try {
    const rawCustomerId = String(req.body?.customerId || '').trim()
    const password = String(req.body?.password || '')

    if (!rawCustomerId || !CUSTOMER_ID_PATTERN.test(rawCustomerId)) {
      return res.status(400).json({
        message: 'Customer ID must be 4-20 alphanumeric characters.',
      })
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters.',
      })
    }

    const normalizedCustomerId = rawCustomerId.toUpperCase()
    const customer = await Customer.findOne({
      customerId: normalizedCustomerId,
    }).select('+passwordHash')

    // Always verify password before checking account status so inactive accounts cannot be enumerated.
    if (!customer || !(await bcrypt.compare(password, customer.passwordHash))) {
      await logUserAction({
        customerId: normalizedCustomerId,
        action: 'LOGIN_FAILED',
        resource: 'auth',
        status: 'DENIED',
        req,
        details: 'Invalid Customer ID or Password',
      })
      return res.status(401).json({
        message: 'Invalid Customer ID or Password. Please try again.',
      })
    }

    const accounts = await Account.find({ customerId: normalizedCustomerId })
    const inactiveError = getInactiveAccountResponse(customer, accounts)
    if (inactiveError) {
      await logUserAction({
        customerId: customer.customerId,
        action: 'LOGIN_DENIED_INACTIVE',
        resource: 'auth',
        status: 'DENIED',
        req,
        details: inactiveError.code,
      })
      return res.status(inactiveError.statusCode).json({
        code: inactiveError.code,
        message: inactiveError.message,
      })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      return res.status(500).json({
        message: 'Server authentication configuration is missing.',
      })
    }

    const token = jwt.sign(
      {
        customerId: customer.customerId,
        status: customer.status,
      },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    )

    const hydratedAccounts = await getHydratedAccounts(
      customer.customerId,
      accounts
    )

    await logUserAction({
      customerId: customer.customerId,
      action: 'LOGIN_SUCCESS',
      resource: 'auth',
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      token,
      customer: toSafeCustomerProfile(customer, hydratedAccounts),
    })
  } catch (error) {
    return next(error)
  }
}

async function getCurrentCustomer(req, res, next) {
  try {
    const hydratedAccounts = await getHydratedAccounts(
      req.customer.customerId,
      req.accounts
    )

    return res.status(200).json({
      customer: toSafeCustomerProfile(req.customer, hydratedAccounts),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  registerCustomer,
  verifyCustomerId,
  loginCustomer,
  getCurrentCustomer,
}
