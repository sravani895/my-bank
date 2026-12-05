const mongoose = require('mongoose')

const customerSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Locked'],
      default: 'Active',
    },
    persona: {
      type: String,
      enum: ['Salaried', 'Business', 'Student', 'Senior', 'Standard'],
      default: 'Standard',
    },
    consentAccepted: {
      type: Boolean,
      default: true,
    },
    consentAcceptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

customerSchema.methods.toSafeObject = function toSafeObject() {
  return {
    customerId: this.customerId,
    fullName: this.fullName,
    email: this.email,
    status: this.status,
    persona: this.persona || 'Standard',
    consentAccepted: Boolean(this.consentAccepted),
    consentAcceptedAt: this.consentAcceptedAt || null,
  }
}

const Customer = mongoose.model('Customer', customerSchema)

module.exports = { Customer }
