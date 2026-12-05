const { OtpChallenge } = require('../models/OtpChallenge')

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_TTL_MS = 5 * 60 * 1000

async function sendTransferOtp(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    if (!email || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: 'A valid registered email address is required to send OTP.',
      })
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

    return res.status(200).json({
      otp,
      email,
      transactionRef,
      expiresAt: expiresAt.getTime(),
      message: 'OTP generated and sent to your registered email address.',
    })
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
