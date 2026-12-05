const mongoose = require('mongoose')

const auditLogSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    resource: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'DENIED'],
      default: 'SUCCESS',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    details: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

const AuditLog = mongoose.model('AuditLog', auditLogSchema)

module.exports = { AuditLog }
