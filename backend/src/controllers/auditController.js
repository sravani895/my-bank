const { AuditLog } = require('../models/AuditLog')
const { logUserAction } = require('../utils/auditLogger')

async function getAuditLogs(req, res, next) {
  try {
    const customerId = req.customer.customerId
    const logs = await AuditLog.find({ customerId })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean()

    await logUserAction({
      customerId,
      action: 'VIEW_AUDIT_LOGS',
      resource: 'audit-logs',
      status: 'SUCCESS',
      req,
    })

    return res.status(200).json({
      customerId,
      logs,
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { getAuditLogs }
