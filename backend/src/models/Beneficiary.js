const mongoose = require('mongoose')

const beneficiarySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
    customerId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    accountNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    destinationAccountNumber: {
      type: String,
      required: true,
      trim: true,
    },
    beneficiaryName: {
      type: String,
      required: true,
      trim: true,
    },
    bankName: {
      type: String,
      default: 'MyBank',
      trim: true,
    },
    ifscCode: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
  },
  {
    timestamps: true,
  }
)

beneficiarySchema.index(
  { accountNumber: 1, destinationAccountNumber: 1 },
  { unique: true }
)

const Beneficiary = mongoose.model('Beneficiary', beneficiarySchema)

module.exports = { Beneficiary }
