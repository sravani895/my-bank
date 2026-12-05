const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { Customer } = require('../models/Customer')
const { getInactiveAccountResponse } = require('../utils/accountStatus')

const CUSTOMER_ID_PATTERN = /^[A-Za-z0-9_-]{4,20}$/

function toSafeCustomer(customer) {
  if (typeof customer.toSafeObject === 'function') {
    return customer.toSafeObject()
  }
  const safeCustomer = { ...customer }
  delete safeCustomer.passwordHash
  delete safeCustomer._id
  delete safeCustomer.__v
  return safeCustomer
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
      return res.status(401).json({
        message: 'Invalid Customer ID or Password. Please try again.',
      })
    }

    const inactiveError = getInactiveAccountResponse(customer)
    if (inactiveError) {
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

    return res.status(200).json({
      token,
      customer: toSafeCustomer(customer),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { loginCustomer }
