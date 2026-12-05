const mongoose = require('mongoose')

const accountSchema = new mongoose.Schema(
  {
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
      unique: true,
      trim: true,
    },
    accountHolderName: {
      type: String,
      required: true,
      trim: true,
    },
    accountType: {
      type: String,
      enum: ['Savings', 'Current'],
      required: true,
    },
    availableBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    accountCreationDate: {
      type: String,
      required: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
    },
    ifscCode: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Frozen', 'Closed'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
)

accountSchema.methods.toPlainObject = function toPlainObject() {
  return {
    customerId: this.customerId,
    accountNumber: this.accountNumber,
    accountHolderName: this.accountHolderName,
    accountType: this.accountType,
    availableBalance: this.availableBalance,
    currency: this.currency,
    accountCreationDate: this.accountCreationDate,
    branch: this.branch,
    ifscCode: this.ifscCode,
    status: this.status,
  }
}

const Account = mongoose.model('Account', accountSchema)

module.exports = { Account }
