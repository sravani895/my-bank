const express = require('express')
const cors = require('cors')
const authRoutes = require('./routes/authRoutes')
const accountRoutes = require('./routes/accountRoutes')
const transferRoutes = require('./routes/transferRoutes')
const otpRoutes = require('./routes/otpRoutes')
const auditRoutes = require('./routes/auditRoutes')

function createApp() {
  const app = express()

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  )
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/accounts', accountRoutes)
  app.use('/api/transfers', transferRoutes)
  app.use('/api/otp', otpRoutes)
  app.use('/api/audit-logs', auditRoutes)

  app.use((_req, res) => {
    res.status(404).json({ message: 'Requested API route was not found.' })
  })

  app.use((err, _req, res, _next) => {
    console.error(err)
    const statusCode = err.statusCode || 500
    res.status(statusCode).json({
      message: err.message || 'An unexpected server error occurred.',
    })
  })

  return app
}

module.exports = { createApp }
