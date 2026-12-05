const mongoose = require('mongoose')

const transactionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    accountNumber: { type: String, required: true },
    amount: { type: Number, required: true },
    remarks: { type: String, required: true, trim: true },
    transactionDate: { type: String, required: true },
    transactionType: {
      type: String,
      enum: ['CR', 'DR'],
      required: true,
    },
  },
  { _id: false }
)

const beneficiarySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    destinationAccountNumber: { type: String, required: true, trim: true },
    beneficiaryName: { type: String, required: true, trim: true },
    bankName: { type: String, default: 'MyBank', trim: true },
  },
  { _id: false }
)

const accountSchema = new mongoose.Schema(
  {
    accountNumber: { type: String, required: true, trim: true },
    accountHolderName: { type: String, required: true, trim: true },
    accountType: {
      type: String,
      enum: ['Savings', 'Current'],
      required: true,
    },
    availableBalance: { type: Number, required: true, default: 0 },
    currency: { type: String, default: 'INR' },
    accountCreationDate: { type: String, required: true },
    branch: { type: String, required: true, trim: true },
    ifscCode: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Frozen', 'Closed'],
      default: 'Active',
    },
    transactions: { type: [transactionSchema], default: [] },
    beneficiaries: { type: [beneficiarySchema], default: [] },
  },
  { _id: false }
)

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
    accounts: {
      type: [accountSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
)

/**
 * Checks whether the customer profile is active and has at least one active bank account.
 */
customerSchema.methods.hasActiveLoginAccess = function hasActiveLoginAccess() {
  if (this.status !== 'Active') {
    return false
  }
  return Array.isArray(this.accounts) && this.accounts.some((acc) => acc.status === 'Active')
}

customerSchema.methods.toSafeObject = function toSafeObject() {
  const plain = typeof this.toObject === 'function' ? this.toObject() : { ...this }
  delete plain.passwordHash
  delete plain._id
  delete plain.__v
  return plain
}

const Customer = mongoose.model('Customer', customerSchema)

module.exports = { Customer }
