import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Search,
  Users,
} from 'lucide-react'
import { getAccountSummary, getBeneficiaries } from '../services/authService'
import { maskAccountNumber } from '../utils/formatters'

function Beneficiaries({ customer, token }) {
  const { accountNumber: rawAccountNumber } = useParams()
  const navigate = useNavigate()
  const paramAccountNumber = rawAccountNumber
    ? decodeURIComponent(rawAccountNumber)
    : ''

  const [accounts, setAccounts] = useState(() => customer?.accounts || [])
  const [selectedAccountNumber, setSelectedAccountNumber] = useState(
    () => customer?.accounts?.[0]?.accountNumber || ''
  )
  const [beneficiaryData, setBeneficiaryData] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const activeAccountNumber =
    paramAccountNumber || selectedAccountNumber || accounts[0]?.accountNumber || ''

  useEffect(() => {
    if (!customer?.customerId) return

    let isCancelled = false

    const loadAccounts = async () => {
      try {
        const summary = await getAccountSummary({
          customerId: customer.customerId,
          token,
        })
        if (isCancelled) return
        const list = summary?.accounts || []
        setAccounts(list)
      } catch {
        // Handled when retrieving beneficiaries if account list fails
      }
    }

    loadAccounts()

    return () => {
      isCancelled = true
    }
  }, [customer?.customerId, token])

  useEffect(() => {
    if (!customer?.customerId || !activeAccountNumber) return

    let isCancelled = false

    const loadBeneficiaries = async () => {
      setIsLoading(true)
      setError('')
      try {
        const result = await getBeneficiaries({
          customerId: customer.customerId,
          accountNumber: activeAccountNumber,
          token,
        })
        if (isCancelled) return
        setBeneficiaryData(result)
      } catch (err) {
        if (isCancelled) return
        setError(err.message || 'Unable to retrieve beneficiaries.')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadBeneficiaries()

    return () => {
      isCancelled = true
    }
  }, [customer?.customerId, activeAccountNumber, token])

  if (!customer) return null

  const beneficiaries = beneficiaryData?.beneficiaries || []
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredBeneficiaries = normalizedQuery
    ? beneficiaries.filter(
        (item) =>
          item.beneficiaryName.toLowerCase().includes(normalizedQuery) ||
          item.destinationAccountNumber.toLowerCase().includes(normalizedQuery) ||
          maskAccountNumber(item.destinationAccountNumber)
            .toLowerCase()
            .includes(normalizedQuery)
      )
    : beneficiaries

  const handleAccountChange = (event) => {
    const nextAccount = event.target.value
    setSelectedAccountNumber(nextAccount)
    setSearchQuery('')
    if (paramAccountNumber) {
      navigate(`/account-details/${encodeURIComponent(nextAccount)}/beneficiaries`)
    }
  }

  return (
    <section className="account-page" aria-labelledby="beneficiaries-heading">
      <div className="back-links-row">
        <Link to="/account-summary" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Account Summary</span>
        </Link>
        {activeAccountNumber && (
          <Link
            to={`/account-details/${encodeURIComponent(activeAccountNumber)}`}
            className="back-link"
          >
            <span>View Account Details</span>
          </Link>
        )}
      </div>

      <div className="account-banner">
        <div>
          <span className="banner-kicker">Beneficiaries</span>
          <h1 id="beneficiaries-heading" className="account-greeting">
            Account Beneficiaries
          </h1>
          <p className="account-meta">
            {beneficiaryData
              ? `${beneficiaryData.accountType} Account • ${maskAccountNumber(
                  beneficiaryData.accountNumber
                )}`
              : `Customer ID: ${customer.customerId}`}
          </p>
        </div>

        <div className="balance-box">
          <div className="balance-label">Registered Beneficiaries</div>
          <div className="balance-amount">{beneficiaries.length}</div>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="beneficiaries-toolbar">
        {accounts.length > 0 && (
          <div className="toolbar-field">
            <label htmlFor="accountSelect" className="form-label">
              Account
            </label>
            <select
              id="accountSelect"
              className="account-select"
              value={activeAccountNumber}
              onChange={handleAccountChange}
            >
              {accounts.map((acc) => (
                <option key={acc.accountNumber} value={acc.accountNumber}>
                  {acc.accountType} — {maskAccountNumber(acc.accountNumber)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="toolbar-field toolbar-search">
          <label htmlFor="beneficiarySearch" className="form-label">
            Search Beneficiaries
          </label>
          <div className="input-wrapper">
            <span className="input-icon" aria-hidden="true">
              <Search size={16} />
            </span>
            <input
              id="beneficiarySearch"
              type="text"
              className="form-input"
              placeholder="Search by beneficiary name or account number"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="transactions-card">
        <div className="transactions-header">
          <div>
            <h2 className="transactions-title">
              <Users
                size={18}
                aria-hidden="true"
                style={{ verticalAlign: 'text-bottom', marginRight: '0.45rem' }}
              />
              All Beneficiaries
            </h2>
            <p className="section-subtitle">
              Showing {filteredBeneficiaries.length} of {beneficiaries.length}{' '}
              {beneficiaries.length === 1 ? 'beneficiary' : 'beneficiaries'}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>
            Loading beneficiaries...
          </div>
        ) : filteredBeneficiaries.length === 0 ? (
          <div style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>
            {beneficiaries.length === 0
              ? 'No beneficiaries found for this account.'
              : 'No beneficiaries match your search.'}
          </div>
        ) : (
          <div className="transactions-table-wrap">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Beneficiary Name</th>
                  <th>Destination Account Number</th>
                  <th>Bank</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBeneficiaries.map((beneficiary) => (
                  <tr key={beneficiary.id}>
                    <td style={{ fontWeight: 600 }}>
                      {beneficiary.beneficiaryName}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)' }}>
                      <span className="inline-mono-cell">
                        <CreditCard size={15} aria-hidden="true" />
                        <span>
                          {maskAccountNumber(beneficiary.destinationAccountNumber)}
                        </span>
                      </span>
                    </td>
                    <td>{beneficiary.bankName || 'MyBank'}</td>
                    <td>
                      <Link
                        to={`/fund-transfer?account=${encodeURIComponent(
                          activeAccountNumber
                        )}&beneficiary=${encodeURIComponent(
                          beneficiary.destinationAccountNumber
                        )}`}
                        className="btn-table-action"
                      >
                        Transfer Funds
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

export default Beneficiaries
