const jwt = require('jsonwebtoken')
const { Customer } = require('../models/Customer')
const { Account } = require('../models/Account')
const { getInactiveAccountResponse } = require('../utils/accountStatus')

async function authenticateCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    const [scheme, token] = authHeader.split(' ')

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({
        message: 'Authentication required. Please log in to continue.',
      })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      return res.status(500).json({
        message: 'Server authentication configuration is missing.',
      })
    }

    let decoded
    try {
      decoded = jwt.verify(token, jwtSecret)
    } catch {
      return res.status(401).json({
        message: 'Session expired or invalid token. Please log in again.',
      })
    }

    const normalizedCustomerId = String(decoded.customerId || '')
      .trim()
      .toUpperCase()
    const requestedCustomerId =
      req.query?.customerId || req.body?.customerId || ''
    if (
      requestedCustomerId &&
      String(requestedCustomerId).trim().toUpperCase() !== normalizedCustomerId
    ) {
      return res.status(403).json({
        message: 'You are not authorized to access another customer record.',
      })
    }

    const customer = await Customer.findOne({ customerId: normalizedCustomerId })
    if (!customer) {
      return res.status(401).json({
        message: 'Customer record could not be found.',
      })
    }

    const accounts = await Account.find({ customerId: normalizedCustomerId })
    const inactiveError = getInactiveAccountResponse(customer, accounts)
    if (inactiveError) {
      return res.status(inactiveError.statusCode).json({
        code: inactiveError.code,
        message: inactiveError.message,
      })
    }

    req.customer = customer
    req.accounts = accounts
    req.auth = decoded
    return next()
  } catch (error) {
    return next(error)
  }
}

module.exports = { authenticateCustomer }
