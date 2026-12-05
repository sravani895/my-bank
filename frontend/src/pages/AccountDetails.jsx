import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Users,
} from 'lucide-react'
import { getAccountDetails } from '../services/authService'
import { formatCurrency, maskAccountNumber } from '../utils/formatters'

function formatDate(dateString) {
  if (!dateString) return '—'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date)
}

function AccountDetails({ customer, token }) {
  const { accountNumber: rawAccountNumber } = useParams()
  const accountNumber = decodeURIComponent(rawAccountNumber || '')

  const [account, setAccount] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!customer?.customerId || !accountNumber) return

    let isCancelled = false

    const loadDetails = async () => {
      setIsLoading(true)
      setError('')
      try {
        const details = await getAccountDetails({
          customerId: customer.customerId,
          accountNumber,
          token,
        })
        if (isCancelled) return
        setAccount(details)
      } catch (err) {
        if (isCancelled) return
        setError(err.message || 'Unable to retrieve account details.')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadDetails()

    return () => {
      isCancelled = true
    }
  }, [customer?.customerId, accountNumber, token])

  if (!customer) return null

  const transactions = account?.transactions || []

  const handleFilterSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const details = await getAccountDetails({
        customerId: customer.customerId,
        accountNumber,
        from: fromDate,
        to: toDate,
        token,
      })
      setAccount(details)
    } catch (err) {
      setError(err.message || 'Unable to filter transactions.')
    }
  }

  const handleResetFilter = async () => {
    setFromDate('')
    setToDate('')
    setError('')
    try {
      const details = await getAccountDetails({
        customerId: customer.customerId,
        accountNumber,
        token,
      })
      setAccount(details)
    } catch (err) {
      setError(err.message || 'Unable to reload transactions.')
    }
  }

  return (
    <section className="account-page" aria-labelledby="account-details-heading">
      <div>
        <Link to="/account-summary" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Account Summary</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="detail-card">Loading account details...</div>
      ) : error ? (
        <div className="alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : account ? (
        <>
          <div className="account-banner">
            <div>
              <span className="banner-kicker">
                Account Details • {account.accountType} Account
              </span>
              <h1 id="account-details-heading" className="account-greeting">
                {account.accountHolderName}
              </h1>
              <p className="account-meta">
                Account Number: {maskAccountNumber(account.accountNumber)} •{' '}
                {account.branch} ({account.ifscCode})
              </p>
            </div>

            <div className="balance-box">
              <div className="balance-label">Available Balance</div>
              <div className="balance-amount">
                {formatCurrency(account.availableBalance, account.currency)}
              </div>
              <div className="banner-actions">
                <Link
                  to={`/fund-transfer?account=${encodeURIComponent(
                    account.accountNumber
                  )}`}
                  className="btn-banner-link"
                >
                  <span>Transfer Funds</span>
                </Link>
                <Link
                  to={`/account-details/${encodeURIComponent(
                    account.accountNumber
                  )}/beneficiaries`}
                  className="btn-banner-link"
                >
                  <Users size={15} aria-hidden="true" />
                  <span>Manage Beneficiaries</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="details-grid">
            <div className="detail-card">
              <div className="detail-label">Account Number</div>
              <div className="detail-value mono">
                <CreditCard size={16} aria-hidden="true" />
                <span>{maskAccountNumber(account.accountNumber)}</span>
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Available Balance</div>
              <div className="detail-value">
                {formatCurrency(account.availableBalance, account.currency)}
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Account Creation Date</div>
              <div className="detail-value">
                <Calendar size={16} aria-hidden="true" />
                <span>{formatDate(account.accountCreationDate)}</span>
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Account Status</div>
              <div className="detail-value">
                <span className="status-pill">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {account.status}
                </span>
              </div>
            </div>
          </div>

          <div className="transactions-card">
            <div className="transactions-header">
              <div>
                <h2 className="transactions-title">Last 10 Transactions</h2>
                <p className="section-subtitle">
                  Showing {transactions.length} most recent{' '}
                  {transactions.length === 1 ? 'transaction' : 'transactions'} for
                  account {maskAccountNumber(account.accountNumber)}
                </p>
              </div>
            </div>

            <form className="date-filter-bar" onSubmit={handleFilterSubmit}>
              <div className="date-filter-field">
                <label htmlFor="detailsFromDate" className="form-label">
                  From Date
                </label>
                <input
                  id="detailsFromDate"
                  type="date"
                  className="form-input no-icon"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="date-filter-field">
                <label htmlFor="detailsToDate" className="form-label">
                  To Date
                </label>
                <input
                  id="detailsToDate"
                  type="date"
                  className="form-input no-icon"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
              <div className="date-filter-actions">
                <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                  Search Date Range
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleResetFilter}
                >
                  Reset
                </button>
              </div>
            </form>

            {transactions.length === 0 ? (
              <div style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>
                No transactions available for the selected range.
              </div>
            ) : (
              <div className="transactions-table-wrap">
                <table className="transactions-table">
                  <thead>
                    <tr>
                      <th>Account Number</th>
                      <th>Amount</th>
                      <th>Remarks</th>
                      <th>Transaction Date</th>
                      <th>Transaction Type (CR/DR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => {
                      const txType = (tx.transactionType || 'DR').toUpperCase()
                      const isCredit = txType === 'CR'

                      return (
                        <tr key={tx.id}>
                          <td style={{ fontFamily: 'var(--mono)' }}>
                            {maskAccountNumber(
                              tx.accountNumber || account.accountNumber
                            )}
                          </td>
                          <td className={isCredit ? 'tx-credit' : 'tx-debit'}>
                            {isCredit ? '+' : '-'}
                            {formatCurrency(tx.amount, account.currency)}
                          </td>
                          <td>{tx.remarks}</td>
                          <td>{formatDate(tx.transactionDate)}</td>
                          <td>
                            <span
                              className={`tx-type-badge ${
                                isCredit ? 'tx-type-cr' : 'tx-type-dr'
                              }`}
                            >
                              {txType}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </section>
  )
}

export default AccountDetails
