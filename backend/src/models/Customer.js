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
  }
}

const Customer = mongoose.model('Customer', customerSchema)

module.exports = { Customer }
