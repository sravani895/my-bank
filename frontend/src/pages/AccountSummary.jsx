import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Sparkles,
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
  const [revealedAccounts, setRevealedAccounts] = useState({})

  const toggleRevealAccount = (event, accountNumber) => {
    event.preventDefault()
    event.stopPropagation()
    setRevealedAccounts((prev) => ({
      ...prev,
      [accountNumber]: !prev[accountNumber],
    }))
  }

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
  const upcomingTransactions = summary?.upcomingTransactions || []
  const personalizedProducts = summary?.personalizedProducts || []
  const persona = summary?.persona || customer.persona || 'Standard'

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.availableBalance || 0),
    0
  )

  return (
    <section className="account-page" aria-labelledby="account-summary-heading">
      <div className="account-banner">
        <div>
          <span className="banner-kicker">
            Personalized Dashboard • {persona} Profile
          </span>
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
            Click any account below to view full account details and transactions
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
                    <span className="summary-field-value mono account-number-row">
                      <CreditCard size={14} aria-hidden="true" />
                      <span>
                        {revealedAccounts[account.accountNumber]
                          ? account.accountNumber
                          : maskAccountNumber(account.accountNumber)}
                      </span>
                      <button
                        type="button"
                        className="account-eye-toggle"
                        onClick={(event) =>
                          toggleRevealAccount(event, account.accountNumber)
                        }
                        aria-label={
                          revealedAccounts[account.accountNumber]
                            ? 'Hide full account number'
                            : 'Show full account number'
                        }
                        title={
                          revealedAccounts[account.accountNumber]
                            ? 'Hide full account number'
                            : 'Show full account number'
                        }
                      >
                        {revealedAccounts[account.accountNumber] ? (
                          <EyeOff size={15} aria-hidden="true" />
                        ) : (
                          <Eye size={15} aria-hidden="true" />
                        )}
                      </button>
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

      <div className="dashboard-split-grid">
        <div className="transactions-card">
          <div className="transactions-header">
            <div>
              <h2 className="transactions-title">
                <CalendarClock
                  size={18}
                  aria-hidden="true"
                  style={{ verticalAlign: 'text-bottom', marginRight: '0.45rem' }}
                />
                Upcoming Transaction Summary
              </h2>
              <p className="section-subtitle">
                Scheduled bills, SIPs, and expected settlements
              </p>
            </div>
          </div>

          {upcomingTransactions.length === 0 ? (
            <div style={{ padding: '1.25rem', color: 'var(--text-muted)' }}>
              No upcoming scheduled transactions found.
            </div>
          ) : (
            <div className="upcoming-list">
              {upcomingTransactions.map((item) => {
                const isCredit = item.transactionType === 'CR'
                return (
                  <div key={item.id} className="upcoming-row">
                    <div>
                      <div className="upcoming-title">{item.title}</div>
                      <div className="upcoming-meta">
                        {item.category} • {maskAccountNumber(item.accountNumber)} • Due{' '}
                        {item.dueDate}
                      </div>
                    </div>
                    <div className={isCredit ? 'tx-credit' : 'tx-debit'}>
                      {isCredit ? '+' : '-'}
                      {formatCurrency(item.amount, 'INR')}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="transactions-card">
          <div className="transactions-header">
            <div>
              <h2 className="transactions-title">
                <Sparkles
                  size={18}
                  aria-hidden="true"
                  style={{ verticalAlign: 'text-bottom', marginRight: '0.45rem' }}
                />
                Personalized Products ({persona})
              </h2>
              <p className="section-subtitle">
                Curated offers tailored to your customer profile
              </p>
            </div>
          </div>

          {personalizedProducts.length === 0 ? (
            <div style={{ padding: '1.25rem', color: 'var(--text-muted)' }}>
              No personalized recommendations available right now.
            </div>
          ) : (
            <div className="products-list">
              {personalizedProducts.map((product) => (
                <div key={product.id} className="product-item">
                  <span className="product-category-pill">{product.category}</span>
                  <div className="product-name">{product.name}</div>
                  <p className="product-highlight">{product.highlight}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default AccountSummary
