const { Account } = require('../models/Account')
const { Beneficiary } = require('../models/Beneficiary')

function toPlainAccount(account) {
  if (typeof account.toPlainObject === 'function') {
    return account.toPlainObject()
  }
  return {
    customerId: account.customerId,
    accountNumber: account.accountNumber,
    accountHolderName: account.accountHolderName,
    accountType: account.accountType,
    availableBalance: account.availableBalance,
    currency: account.currency,
    accountCreationDate: account.accountCreationDate,
    branch: account.branch,
    ifscCode: account.ifscCode,
    status: account.status,
  }
}

async function getHydratedAccounts(customerId, existingAccounts = null) {
  const accounts = existingAccounts || (await Account.find({ customerId }))
  const beneficiaries = await Beneficiary.find({ customerId })

  const beneficiariesByAccount = new Map()
  for (const beneficiary of beneficiaries) {
    const key = beneficiary.accountNumber
    if (!beneficiariesByAccount.has(key)) {
      beneficiariesByAccount.set(key, [])
    }
    beneficiariesByAccount.get(key).push({
      id: beneficiary.id,
      destinationAccountNumber: beneficiary.destinationAccountNumber,
      beneficiaryName: beneficiary.beneficiaryName,
      bankName: beneficiary.bankName,
      ifscCode: beneficiary.ifscCode || '',
    })
  }

  return accounts.map((account) => {
    const plain = toPlainAccount(account)
    return {
      ...plain,
      beneficiaries: beneficiariesByAccount.get(plain.accountNumber) || [],
    }
  })
}

function toSafeCustomerProfile(customer, accounts = []) {
  const base =
    typeof customer.toSafeObject === 'function'
      ? customer.toSafeObject()
      : {
          customerId: customer.customerId,
          fullName: customer.fullName,
          email: customer.email,
          status: customer.status,
        }

  return {
    ...base,
    accounts,
  }
}

module.exports = {
  toPlainAccount,
  getHydratedAccounts,
  toSafeCustomerProfile,
}
