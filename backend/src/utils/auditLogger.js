const { AuditLog } = require('../models/AuditLog')

async function logUserAction({
  customerId,
  action,
  resource,
  status = 'SUCCESS',
  req = null,
  details = '',
}) {
  try {
    if (!customerId || !action || !resource) return
    await AuditLog.create({
      customerId: String(customerId).trim().toUpperCase(),
      action,
      resource,
      status,
      ipAddress: req?.ip || req?.socket?.remoteAddress || '',
      userAgent: req?.headers?.['user-agent'] || '',
      details,
    })
  } catch (err) {
    // Audit logging should never crash the primary banking operation.
    console.error('Audit log write failed:', err.message)
  }
}

module.exports = { logUserAction }
