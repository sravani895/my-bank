const { OtpChallenge } = require('../models/OtpChallenge')

async function verifyAndConsumeOtp({ email, otp, transactionRef }) {
  const trimmedOtp = String(otp || '').trim()
  if (!trimmedOtp) {
    return {
      statusCode: 400,
      message: 'Please enter the OTP sent to your email.',
    }
  }

  const trimmedRef = String(transactionRef || '').trim()
  if (trimmedRef) {
    const challenge = await OtpChallenge.findOne({
      transactionRef: trimmedRef,
      email: String(email || '').trim().toLowerCase(),
    })

    if (!challenge || challenge.used) {
      return {
        statusCode: 400,
        message: 'OTP challenge not found or already used.',
      }
    }

    if (Date.now() > new Date(challenge.expiresAt).getTime()) {
      return {
        statusCode: 400,
        message: 'OTP has expired. Please request a new OTP.',
      }
    }

    if (challenge.otp !== trimmedOtp) {
      return {
        statusCode: 400,
        message: 'Invalid OTP. The entered OTP does not match this transaction.',
      }
    }

    challenge.used = true
    await challenge.save()
  }

  return null
}

module.exports = { verifyAndConsumeOtp }
