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

module.exports = { getInactiveAccountResponse }
