const nodemailer = require('nodemailer')

let cachedEtherealTransporter = null

async function getTransporter() {
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    const port = Number(process.env.SMTP_PORT) || 587
    const secure =
      process.env.SMTP_SECURE === 'true' || port === 465

    return {
      mode: 'email',
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }),
      from: process.env.SMTP_FROM || `"MyBank Security" <${process.env.SMTP_USER}>`,
    }
  }

  if (process.env.OTP_EMAIL_MODE === 'ethereal') {
    if (!cachedEtherealTransporter) {
      const testAccount = await nodemailer.createTestAccount()
      cachedEtherealTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      })
    }

    return {
      mode: 'ethereal',
      transporter: cachedEtherealTransporter,
      from: '"MyBank Security" <no-reply@mybank.example.com>',
    }
  }

  return null
}

async function sendOtpEmail({
  email,
  otp,
  transactionRef,
  expiresInMinutes = 5,
  purpose = 'transfer',
}) {
  try {
    const mailConfig = await getTransporter()
    if (!mailConfig) {
      return { deliveryMode: 'simulated-email', previewUrl: null }
    }

    const actionTitle =
      purpose === 'add-beneficiary'
        ? 'Beneficiary Addition'
        : 'Fund Transfer'
    const subject = `MyBank ${actionTitle} OTP (${transactionRef})`
    const text = [
      `MyBank ${actionTitle} Verification`,
      '',
      `Your One-Time Password (OTP) is: ${otp}`,
      `Reference: ${transactionRef}`,
      `This OTP is valid for ${expiresInMinutes} minutes and can be used only once.`,
      '',
      'If you did not initiate this request, please contact MyBank support immediately.',
    ].join('\n')

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0f172a; margin-top: 0;">MyBank ${actionTitle} Verification</h2>
        <p style="color: #334155;">Use the One-Time Password below to authorize this ${actionTitle.toLowerCase()}:</p>
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #1d4ed8;">${otp}</span>
        </div>
        <p style="color: #475569; font-size: 14px;">
          <strong>Reference:</strong> ${transactionRef}<br/>
          <strong>Validity:</strong> ${expiresInMinutes} minutes (single use)
        </p>
        <p style="color: #64748b; font-size: 12px; margin-bottom: 0;">
          Do not share this OTP with anyone. MyBank will never call you asking for your OTP.
        </p>
      </div>
    `

    const info = await mailConfig.transporter.sendMail({
      from: mailConfig.from,
      to: email,
      subject,
      text,
      html,
    })

    const previewUrl =
      mailConfig.mode === 'ethereal'
        ? nodemailer.getTestMessageUrl(info) || null
        : null

    return {
      deliveryMode: mailConfig.mode,
      previewUrl,
      messageId: info.messageId,
    }
  } catch (err) {
    if (process.env.OTP_EMAIL_MODE === 'ethereal' && !process.env.SMTP_HOST) {
      console.warn('Ethereal email delivery failed, falling back to simulated OTP:', err.message)
      return { deliveryMode: 'simulated-email', previewUrl: null }
    }
    throw err
  }
}

module.exports = { sendOtpEmail }
