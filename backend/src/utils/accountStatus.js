const { Customer } = require('../models/Customer')
const { Account } = require('../models/Account')

function getInactiveAccountResponse(customer, accounts = null) {
  if (!customer) {
    return null
  }

  if (customer.status === 'Locked') {
    return {
      statusCode: 403,
      code: 'ACCOUNT_LOCKED',
      message: 'Your account is locked. Please contact customer support.',
    }
  }

  if (customer.status && customer.status !== 'Active') {
    return {
      statusCode: 403,
      code: 'ACCOUNT_INACTIVE',
      message:
        'Your account is inactive. Login is not allowed. Please contact customer support to reactivate your account.',
    }
  }

  const accountList = Array.isArray(accounts)
    ? accounts
    : Array.isArray(customer.accounts)
      ? customer.accounts
      : []
  const hasActiveAccount = accountList.some((acc) => acc.status === 'Active')

  if (!hasActiveAccount) {
    return {
      statusCode: 403,
      code: 'ACCOUNT_INACTIVE',
      message:
        'Your account is inactive. Login is not allowed. Please contact customer support to reactivate your account.',
    }
  }

  return null
}

async function assertDestinationAccountActive(
  destinationAccountNumber,
  context = 'beneficiary'
) {
  const targetAccount = await Account.findOne({
    accountNumber: destinationAccountNumber,
  })
  if (!targetAccount) {
    return null
  }

  if (targetAccount.status !== 'Active') {
    return {
      statusCode: 403,
      code: 'BENEFICIARY_ACCOUNT_INACTIVE',
      message:
        context === 'transfer'
          ? 'Destination beneficiary account is inactive and cannot receive transfers.'
          : 'Cannot add or update an inactive account as a beneficiary.',
    }
  }

  const targetOwner = await Customer.findOne({
    customerId: targetAccount.customerId,
  })
  if (targetOwner && targetOwner.status !== 'Active') {
    return {
      statusCode: 403,
      code: 'BENEFICIARY_ACCOUNT_INACTIVE',
      message:
        context === 'transfer'
          ? 'Destination beneficiary customer is inactive and cannot receive transfers.'
          : 'Cannot add or update a beneficiary whose customer account is inactive.',
    }
  }

  return null
}

module.exports = {
  getInactiveAccountResponse,
  assertDestinationAccountActive,
}
