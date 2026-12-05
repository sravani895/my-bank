const { Customer } = require('../models/Customer')
const { OtpChallenge } = require('../models/OtpChallenge')
const { logUserAction } = require('../utils/auditLogger')
const { assertDestinationAccountActive } = require('../utils/accountStatus')
const { sendOtpEmail } = require('../utils/emailService')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_TTL_MS = 5 * 60 * 1000

async function sendTransferOtp(req, res, next) {
  try {
    let email = String(req.body?.email || '').trim().toLowerCase()
    const customerId = String(req.body?.customerId || '').trim().toUpperCase()
    const destinationAccountNumber = String(
      req.body?.destinationAccountNumber || ''
    ).trim()
    const purpose =
      req.body?.purpose === 'add-beneficiary' ? 'add-beneficiary' : 'transfer'

    if (customerId) {
      const customerRecord = await Customer.findOne({ customerId })
      if (!customerRecord) {
        return res.status(404).json({
          message: 'Customer record could not be found.',
        })
      }
      email = String(customerRecord.email || '').trim().toLowerCase()
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: 'A valid registered email address is required to send OTP.',
      })
    }

    if (destinationAccountNumber) {
      const inactiveTargetError = await assertDestinationAccountActive(
        destinationAccountNumber,
        'transfer'
      )
      if (inactiveTargetError) {
        if (customerId) {
          await logUserAction({
            customerId,
            action: 'REQUEST_OTP',
            resource: 'otp',
            status: 'DENIED',
            req,
            details: `Destination account ${destinationAccountNumber} is inactive`,
          })
        }
        return res.status(inactiveTargetError.statusCode).json({
          code: inactiveTargetError.code,
          message: inactiveTargetError.message,
        })
      }
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000))
    const transactionRef = `OTPREF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`
    const expiresAt = new Date(Date.now() + OTP_TTL_MS)

    await OtpChallenge.create({
      email,
      otp,
      transactionRef,
      expiresAt,
      used: false,
    })

    const delivery = await sendOtpEmail({
      email,
      otp,
      transactionRef,
      expiresInMinutes: 5,
      purpose,
    })

    if (customerId) {
      await logUserAction({
        customerId,
        action: 'REQUEST_OTP',
        resource: 'otp',
        status: 'SUCCESS',
        req,
        details: `OTP issued (${transactionRef}) via ${delivery.deliveryMode}`,
      })
    }

    const payload = {
      email,
      transactionRef,
      expiresAt: expiresAt.getTime(),
      deliveryMode: delivery.deliveryMode,
      previewUrl: delivery.previewUrl || null,
      message:
        delivery.deliveryMode === 'simulated-email'
          ? 'OTP generated in simulated email preview mode.'
          : `OTP sent to ${email}.`,
    }

    // Only include OTP in API response when running without real/test SMTP email delivery.
    if (delivery.deliveryMode === 'simulated-email') {
      payload.otp = otp
    }

    return res.status(200).json(payload)
  } catch (error) {
    return next(error)
  }
}

async function verifyTransferOtp(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const otp = String(req.body?.otp || '').trim()
    const transactionRef = String(req.body?.transactionRef || '').trim()

    if (!email || !otp || !transactionRef) {
      return res.status(400).json({
        message: 'Email, OTP, and transaction reference are required.',
      })
    }

    const challenge = await OtpChallenge.findOne({ transactionRef, email })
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

    if (challenge.otp !== otp) {
      return res.status(400).json({
        message: 'Invalid OTP. The entered OTP does not match this transaction.',
      })
    }

    return res.status(200).json({
      verified: true,
      transactionRef: challenge.transactionRef,
      message: 'OTP verified successfully.',
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  sendTransferOtp,
  verifyTransferOtp,
}
