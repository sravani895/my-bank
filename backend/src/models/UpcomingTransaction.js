const mongoose = require('mongoose')

const upcomingTransactionSchema = new mongoose.Schema(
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
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Scheduled Payment',
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    dueDate: {
      type: String,
      required: true,
    },
    transactionType: {
      type: String,
      enum: ['CR', 'DR'],
      default: 'DR',
    },
  },
  {
    timestamps: true,
  }
)

const UpcomingTransaction = mongoose.model(
  'UpcomingTransaction',
  upcomingTransactionSchema
)

module.exports = { UpcomingTransaction }
