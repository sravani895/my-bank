const mongoose = require('mongoose')

const transactionSchema = new mongoose.Schema(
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
    amount: {
      type: Number,
      required: true,
    },
    remarks: {
      type: String,
      required: true,
      trim: true,
    },
    transactionDate: {
      type: String,
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      enum: ['CR', 'DR'],
      required: true,
    },
  },
  {
    timestamps: true,
  }
)

const Transaction = mongoose.model('Transaction', transactionSchema)

module.exports = { Transaction }
