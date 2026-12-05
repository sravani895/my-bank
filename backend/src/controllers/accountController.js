function getLastTenTransactions(transactions = []) {
  return [...transactions]
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
    .slice(0, 10)
}

function getSafeAccount(account) {
  return typeof account.toObject === 'function'
    ? account.toObject()
    : { ...account }
}

async function getAccountSummary(req, res, next) {
  try {
    const customer = req.customer
    const safeCustomer =
      typeof customer.toSafeObject === 'function'
        ? customer.toSafeObject()
        : customer

    return res.status(200).json({
      customerId: safeCustomer.customerId,
      fullName: safeCustomer.fullName,
      email: safeCustomer.email,
      status: safeCustomer.status,
      accounts: safeCustomer.accounts || [],
    })
  } catch (error) {
    return next(error)
  }
}

async function getAccountDetails(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = (req.customer.accounts || []).find(
      (account) => account.accountNumber === accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    const plainAccount = getSafeAccount(matchedAccount)
    return res.status(200).json({
      ...plainAccount,
      transactions: getLastTenTransactions(plainAccount.transactions),
    })
  } catch (error) {
    return next(error)
  }
}

async function getBeneficiaries(req, res, next) {
  try {
    const accountNumber = req.params.accountNumber || ''
    const matchedAccount = (req.customer.accounts || []).find(
      (account) => account.accountNumber === accountNumber
    )

    if (!matchedAccount) {
      return res.status(404).json({
        message: 'Account details could not be found for the selected account.',
      })
    }

    const plainAccount = getSafeAccount(matchedAccount)
    return res.status(200).json({
      accountNumber: plainAccount.accountNumber,
      accountType: plainAccount.accountType,
      accountHolderName: plainAccount.accountHolderName,
      beneficiaries: plainAccount.beneficiaries || [],
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  getAccountSummary,
  getAccountDetails,
  getBeneficiaries,
}
