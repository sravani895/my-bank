const mongoose = require('mongoose')

const transferSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    customerId: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
    },
    sourceAccountNumber: {
      type: String,
      required: true,
    },
    sourceAccountType: {
      type: String,
      required: true,
    },
    destinationAccountNumber: {
      type: String,
      required: true,
    },
    beneficiaryName: {
      type: String,
      required: true,
    },
    bankName: {
      type: String,
      default: 'MyBank',
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    remarks: {
      type: String,
      required: true,
      trim: true,
    },
    transactionDate: {
      type: String,
      required: true,
    },
    updatedSourceBalance: {
      type: Number,
      required: true,
    },
    updatedBeneficiaryBalance: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

const Transfer = mongoose.model('Transfer', transferSchema)

module.exports = { Transfer }
