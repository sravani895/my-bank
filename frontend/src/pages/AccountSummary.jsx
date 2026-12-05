import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Wallet,
} from 'lucide-react'
import { getAccountSummary } from '../services/authService'
import { formatCurrency, maskAccountNumber } from '../utils/formatters'

function normalizeAccounts(customerData) {
  if (!customerData) return []
  if (Array.isArray(customerData.accounts) && customerData.accounts.length > 0) {
    return customerData.accounts
  }
  if (customerData.accountNumber) {
    return [
      {
        accountNumber: customerData.accountNumber,
        accountHolderName: customerData.fullName,
        accountType: customerData.accountType || 'Savings',
        availableBalance: customerData.balance ?? 0,
        currency: customerData.currency || 'INR',
        branch: customerData.branch || 'Main Branch',
        ifscCode: customerData.ifscCode || 'MYBK0001001',
        status: customerData.status || 'Active',
        transactions: customerData.transactions || [],
      },
    ]
  }
  return []
}

function AccountSummary({ customer, token }) {
  const [summary, setSummary] = useState(() =>
    customer ? { ...customer, accounts: normalizeAccounts(customer) } : null
  )
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!customer?.customerId) return

    let isCancelled = false

    const loadSummary = async () => {
      setIsLoading(true)
      setError('')
      try {
        const retrieved = await getAccountSummary({
          customerId: customer.customerId,
          token,
        })
        if (isCancelled) return
        const accounts = normalizeAccounts(retrieved)
        setSummary({ ...retrieved, accounts })
      } catch (err) {
        if (isCancelled) return
        setError(err.message || 'Unable to retrieve account summary.')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadSummary()

    return () => {
      isCancelled = true
    }
  }, [customer?.customerId, token])

  if (!customer) return null

  const accounts = summary?.accounts || []
  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.availableBalance || 0),
    0
  )

  return (
    <section className="account-page" aria-labelledby="account-summary-heading">
      <div className="account-banner">
        <div>
          <span className="banner-kicker">Account Summary</span>
          <h1 id="account-summary-heading" className="account-greeting">
            Welcome back, {summary?.fullName || customer.fullName}
          </h1>
          <p className="account-meta">
            Customer ID: {customer.customerId} • {summary?.email || customer.email} •{' '}
            {accounts.length} {accounts.length === 1 ? 'Account' : 'Accounts'}
          </p>
        </div>

        <div className="balance-box">
          <div className="balance-label">Total Available Balance</div>
          <div className="balance-amount">
            {formatCurrency(totalBalance, accounts[0]?.currency || 'INR')}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="section-header">
        <div>
          <h2 className="section-title">Your Accounts Summary</h2>
          <p className="section-subtitle">
            Click any account below to view full account details and the last 10
            transactions
          </p>
        </div>
      </div>

      {isLoading && accounts.length === 0 ? (
        <div className="detail-card">Loading account summary...</div>
      ) : accounts.length === 0 ? (
        <div className="detail-card">No accounts found for this customer.</div>
      ) : (
        <div className="accounts-summary-grid">
          {accounts.map((account) => {
            const typeSlug = (account.accountType || 'savings').toLowerCase()
            const detailsPath = `/account-details/${encodeURIComponent(
              account.accountNumber
            )}`

            return (
              <Link
                key={account.accountNumber}
                to={detailsPath}
                className="account-summary-card account-summary-link"
              >
                <div className="account-card-top">
                  <span className={`account-type-badge type-${typeSlug}`}>
                    <Wallet size={14} aria-hidden="true" />
                    {account.accountType} Account
                  </span>
                  <span className="status-pill">
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {account.status}
                  </span>
                </div>

                <div className="account-summary-fields">
                  <div className="summary-field">
                    <span className="summary-field-label">Account Holder Name</span>
                    <span className="summary-field-value">
                      {account.accountHolderName}
                    </span>
                  </div>

                  <div className="summary-field">
                    <span className="summary-field-label">Account Type</span>
                    <span className="summary-field-value">{account.accountType}</span>
                  </div>

                  <div className="summary-field">
                    <span className="summary-field-label">Account Number</span>
                    <span className="summary-field-value mono">
                      <CreditCard size={14} aria-hidden="true" />
                      {maskAccountNumber(account.accountNumber)}
                    </span>
                  </div>

                  <div className="summary-field">
                    <span className="summary-field-label">Available Balance</span>
                    <span className="summary-field-balance">
                      {formatCurrency(account.availableBalance, account.currency)}
                    </span>
                  </div>
                </div>

                <div className="account-card-footer">
                  <span>View Account Details</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default AccountSummary
