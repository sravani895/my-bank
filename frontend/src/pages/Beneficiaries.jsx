import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import {
  addBeneficiary,
  deleteBeneficiary,
  getAccountSummary,
  getBeneficiaries,
  requestTransferOtp,
  updateBeneficiary,
} from '../services/authService'
import { maskAccountNumber } from '../utils/formatters'

const PRESET_BANKS = [
  'MyBank',
  'HDFC Bank',
  'ICICI Bank',
  'SBI',
  'Axis Bank',
  'Kotak Mahindra',
]
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/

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
  const [successMsg, setSuccessMsg] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [beneficiaryName, setBeneficiaryName] = useState('')
  const [destinationAccountNumber, setDestinationAccountNumber] = useState('')
  const [bankSelection, setBankSelection] = useState('MyBank')
  const [otherBankName, setOtherBankName] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [isUpdatePasswordStep, setIsUpdatePasswordStep] = useState(false)
  const [profilePassword, setProfilePassword] = useState('')
  const [showProfilePassword, setShowProfilePassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [otpChallenge, setOtpChallenge] = useState(null)
  const [enteredOtp, setEnteredOtp] = useState('')
  const formCardRef = useRef(null)
  const nameInputRef = useRef(null)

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
        setAccounts(summary?.accounts || [])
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

  useEffect(() => {
    if (!showForm) return
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    nameInputRef.current?.focus()
  }, [showForm, editingId])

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
    setShowForm(false)
    setEditingId(null)
    setIsUpdatePasswordStep(false)
    setProfilePassword('')
    setShowProfilePassword(false)
    if (paramAccountNumber) {
      navigate(`/account-details/${encodeURIComponent(nextAccount)}/beneficiaries`)
    }
  }

  const openAddForm = () => {
    setEditingId(null)
    setBeneficiaryName('')
    setDestinationAccountNumber('')
    setBankSelection('MyBank')
    setOtherBankName('')
    setIfscCode('')
    setIsUpdatePasswordStep(false)
    setProfilePassword('')
    setShowProfilePassword(false)
    setOtpChallenge(null)
    setEnteredOtp('')
    setShowForm(true)
    setError('')
    setSuccessMsg('')
  }

  const openEditForm = (item) => {
    setEditingId(item.id)
    setBeneficiaryName(item.beneficiaryName)
    setDestinationAccountNumber(item.destinationAccountNumber)
    const itemBank = item.bankName || 'MyBank'
    if (PRESET_BANKS.includes(itemBank)) {
      setBankSelection(itemBank)
      setOtherBankName('')
    } else {
      setBankSelection('Other')
      setOtherBankName(itemBank)
    }
    setIfscCode(item.ifscCode || '')
    setIsUpdatePasswordStep(false)
    setProfilePassword('')
    setShowProfilePassword(false)
    setOtpChallenge(null)
    setEnteredOtp('')
    setShowForm(true)
    setError('')
    setSuccessMsg('')
  }

  const resolvedBankName =
    bankSelection === 'Other' ? otherBankName.trim() : bankSelection

  const validateBeneficiaryFields = () => {
    if (!beneficiaryName.trim() || !destinationAccountNumber.trim()) {
      return 'Beneficiary name and destination account number are required.'
    }
    if (destinationAccountNumber.trim() === activeAccountNumber) {
      return 'Source and destination account numbers cannot be the same.'
    }
    if (bankSelection === 'Other' && !otherBankName.trim()) {
      return 'Please enter the other bank name.'
    }
    const normalizedIfsc = ifscCode.trim().toUpperCase()
    if (resolvedBankName.toLowerCase() !== 'mybank') {
      if (!normalizedIfsc || !IFSC_PATTERN.test(normalizedIfsc)) {
        return 'Please enter a valid 11-character IFSC code (e.g. HDFC0001234).'
      }
    } else if (normalizedIfsc && !IFSC_PATTERN.test(normalizedIfsc)) {
      return 'IFSC code must be 11 characters (e.g. MYBK0001042).'
    }
    return ''
  }

  const handleRequestAddOtp = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMsg('')

    const validationError = validateBeneficiaryFields()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSaving(true)
    try {
      const challenge = await requestTransferOtp({
        email: customer.email,
        customerId: customer.customerId,
        destinationAccountNumber: destinationAccountNumber.trim(),
        purpose: 'add-beneficiary',
      })
      setOtpChallenge(challenge)
      setEnteredOtp('')
    } catch (err) {
      setError(err.message || 'Unable to send OTP for beneficiary addition.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveBeneficiary = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMsg('')

    const validationError = validateBeneficiaryFields()
    if (validationError) {
      setError(validationError)
      return
    }

    if (!editingId && !otpChallenge) {
      return handleRequestAddOtp(event)
    }

    if (editingId && !isUpdatePasswordStep) {
      setIsUpdatePasswordStep(true)
      setProfilePassword('')
      setShowProfilePassword(false)
      return
    }

    if (editingId && !profilePassword) {
      setError('Please enter your login password to update this beneficiary.')
      return
    }

    setIsSaving(true)
    try {
      const result = editingId
        ? await updateBeneficiary({
            customerId: customer.customerId,
            accountNumber: activeAccountNumber,
            beneficiaryId: editingId,
            beneficiaryName,
            destinationAccountNumber,
            bankName: resolvedBankName,
            ifscCode,
            password: profilePassword,
            token,
          })
        : await addBeneficiary({
            customerId: customer.customerId,
            accountNumber: activeAccountNumber,
            beneficiaryName,
            destinationAccountNumber,
            bankName: resolvedBankName,
            ifscCode,
            enteredOtp,
            expectedOtp: otpChallenge?.otp,
            expiresAt: otpChallenge?.expiresAt,
            transactionRef: otpChallenge?.transactionRef,
            token,
          })

      setBeneficiaryData((prev) => ({
        ...prev,
        beneficiaries: result.beneficiaries || [],
      }))
      setSuccessMsg(
        editingId
          ? 'Beneficiary updated successfully.'
          : 'Beneficiary added successfully.'
      )
      setShowForm(false)
      setEditingId(null)
      setIsUpdatePasswordStep(false)
      setProfilePassword('')
      setShowProfilePassword(false)
      setOtpChallenge(null)
      setEnteredOtp('')
    } catch (err) {
      setError(err.message || 'Unable to save beneficiary.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (item) => {
    setError('')
    setSuccessMsg('')
    try {
      const result = await deleteBeneficiary({
        customerId: customer.customerId,
        accountNumber: activeAccountNumber,
        beneficiaryId: item.id,
        token,
      })
      setBeneficiaryData((prev) => ({
        ...prev,
        beneficiaries: result.beneficiaries || [],
      }))
      setSuccessMsg(`Removed ${item.beneficiaryName} from beneficiaries.`)
    } catch (err) {
      setError(err.message || 'Unable to delete beneficiary.')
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
          <span className="banner-kicker">Manage Beneficiaries</span>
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
          <div className="banner-actions">
            <button
              type="button"
              className="btn-banner-link"
              onClick={openAddForm}
            >
              <Plus size={15} aria-hidden="true" />
              <span>Add Beneficiary</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="alert-success" role="status">
          <span>{successMsg}</span>
        </div>
      )}

      {showForm && (
        <div ref={formCardRef} className="transfer-card">
          <h2 className="section-title">
            {editingId
              ? isUpdatePasswordStep
                ? 'Verify Login Password to Update Beneficiary'
                : 'Edit Beneficiary'
              : otpChallenge
                ? 'Verify OTP to Add Beneficiary'
                : 'Add New Beneficiary'}
          </h2>
          <form
            className="login-form"
            style={{ marginTop: '1rem' }}
            onSubmit={handleSaveBeneficiary}
            noValidate
          >
            {(editingId && !isUpdatePasswordStep) ||
            (!editingId && !otpChallenge) ? (
              <>
                <div className="form-row-two">
                  <div className="form-group">
                    <label htmlFor="benName" className="form-label">
                      Beneficiary Name
                    </label>
                    <input
                      ref={nameInputRef}
                      id="benName"
                      type="text"
                      className="form-input no-icon"
                      placeholder="e.g. Meera Iyer"
                      value={beneficiaryName}
                      onChange={(e) => setBeneficiaryName(e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="benAccNum" className="form-label">
                      Destination Account Number
                    </label>
                    <input
                      id="benAccNum"
                      type="text"
                      className="form-input no-icon"
                      placeholder="e.g. 5184 2209 7612"
                      value={destinationAccountNumber}
                      onChange={(e) => setDestinationAccountNumber(e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                </div>

                <div className="form-row-two">
                  <div className="form-group">
                    <label htmlFor="benBank" className="form-label">
                      Bank Name
                    </label>
                    <select
                      id="benBank"
                      className="account-select"
                      value={bankSelection}
                      onChange={(e) => setBankSelection(e.target.value)}
                      disabled={isSaving}
                    >
                      {PRESET_BANKS.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                      <option value="Other">Other Bank</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="benIfsc" className="form-label">
                      IFSC Code{' '}
                      {resolvedBankName.toLowerCase() === 'mybank'
                        ? '(Optional for MyBank)'
                        : '(Required)'}
                    </label>
                    <input
                      id="benIfsc"
                      type="text"
                      maxLength={11}
                      className="form-input no-icon"
                      placeholder={
                        resolvedBankName.toLowerCase() === 'mybank'
                          ? 'e.g. MYBK0001042'
                          : 'e.g. HDFC0001234'
                      }
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      disabled={isSaving}
                    />
                  </div>
                </div>

                {bankSelection === 'Other' && (
                  <div className="form-group">
                    <label htmlFor="benOtherBank" className="form-label">
                      Other Bank Name
                    </label>
                    <input
                      id="benOtherBank"
                      type="text"
                      className="form-input no-icon"
                      placeholder="Enter bank name (e.g. Yes Bank, Bank of Baroda)"
                      value={otherBankName}
                      onChange={(e) => setOtherBankName(e.target.value)}
                      disabled={isSaving}
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="otp-review-box">
                  <div className="summary-field">
                    <span className="summary-field-label">Beneficiary Name</span>
                    <span className="summary-field-value">{beneficiaryName}</span>
                  </div>
                  <div className="summary-field">
                    <span className="summary-field-label">Destination Account</span>
                    <span className="summary-field-value mono">
                      {maskAccountNumber(destinationAccountNumber)}
                    </span>
                  </div>
                  <div className="summary-field">
                    <span className="summary-field-label">Bank</span>
                    <span className="summary-field-value">{resolvedBankName}</span>
                  </div>
                  {ifscCode.trim() && (
                    <div className="summary-field">
                      <span className="summary-field-label">IFSC Code</span>
                      <span className="summary-field-value mono">
                        {ifscCode.trim().toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                {editingId && isUpdatePasswordStep ? (
                  <div className="form-group">
                    <label htmlFor="benProfilePassword" className="form-label">
                      Login Password
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon" aria-hidden="true">
                        <Lock size={18} />
                      </span>
                      <input
                        id="benProfilePassword"
                        type={showProfilePassword ? 'text' : 'password'}
                        className="form-input has-toggle"
                        placeholder="Enter your MyBank login password"
                        autoComplete="current-password"
                        value={profilePassword}
                        onChange={(e) => setProfilePassword(e.target.value)}
                        disabled={isSaving}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowProfilePassword((prev) => !prev)}
                        aria-label={
                          showProfilePassword ? 'Hide password' : 'Show password'
                        }
                        disabled={isSaving}
                      >
                        {showProfilePassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {otpChallenge.isSimulated ? (
                      <div className="demo-box">
                        <div className="demo-box-header">
                          <span className="demo-box-title">
                            <Mail
                              size={14}
                              aria-hidden="true"
                              style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }}
                            />
                            OTP Email Preview ({otpChallenge.transactionRef})
                          </span>
                        </div>
                        <div className="demo-credentials">
                          <span>Email Sent To: {otpChallenge.email}</span>
                          <span>Generated OTP: {otpChallenge.otp}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="demo-box">
                        <div className="demo-box-header">
                          <span className="demo-box-title">
                            <Mail
                              size={14}
                              aria-hidden="true"
                              style={{ verticalAlign: 'text-bottom', marginRight: '0.35rem' }}
                            />
                            OTP Sent to Your Email ({otpChallenge.transactionRef})
                          </span>
                        </div>
                        <div className="demo-credentials">
                          <span>
                            A 6-digit OTP has been emailed to{' '}
                            <strong>{otpChallenge.email}</strong>.
                          </span>
                          {otpChallenge.previewUrl && (
                            <span>
                              Test Inbox:{' '}
                              <a
                                href={otpChallenge.previewUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-link"
                              >
                                Open Sent Email Preview
                              </a>
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="form-group">
                      <label htmlFor="benOtpInput" className="form-label">
                        Enter OTP
                      </label>
                      <div className="input-wrapper">
                        <span className="input-icon" aria-hidden="true">
                          <KeyRound size={18} />
                        </span>
                        <input
                          id="benOtpInput"
                          type="text"
                          inputMode="numeric"
                          className="form-input"
                          placeholder="Enter 6-digit OTP"
                          value={enteredOtp}
                          onChange={(e) => setEnteredOtp(e.target.value)}
                          disabled={isSaving}
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            <div className="transfer-actions-row">
              <button
                type="submit"
                className="btn-primary"
                style={{ width: 'auto' }}
                disabled={isSaving}
              >
                {isSaving
                  ? 'Processing...'
                  : editingId
                    ? isUpdatePasswordStep
                      ? 'Verify Password & Update Beneficiary'
                      : 'Update Beneficiary'
                    : otpChallenge
                      ? 'Verify OTP & Save Beneficiary'
                      : 'Send OTP & Continue'}
              </button>
              {editingId && isUpdatePasswordStep && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setIsUpdatePasswordStep(false)
                    setProfilePassword('')
                    setShowProfilePassword(false)
                    setError('')
                  }}
                  disabled={isSaving}
                >
                  Edit Details
                </button>
              )}
              {!editingId && otpChallenge && (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRequestAddOtp}
                    disabled={isSaving}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    <span>Resend OTP</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setOtpChallenge(null)
                      setEnteredOtp('')
                    }}
                    disabled={isSaving}
                  >
                    Edit Details
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowForm(false)
                  setEditingId(null)
                  setIsUpdatePasswordStep(false)
                  setProfilePassword('')
                  setShowProfilePassword(false)
                  setOtpChallenge(null)
                  setEnteredOtp('')
                }}
                disabled={isSaving}
              >
                Cancel
              </button>
            </div>
          </form>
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
                  <th>IFSC Code</th>
                  <th>Actions</th>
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
                    <td style={{ fontFamily: 'var(--mono)' }}>
                      {beneficiary.ifscCode || '—'}
                    </td>
                    <td>
                      <div className="table-actions-group">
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
                        <button
                          type="button"
                          className="btn-table-icon"
                          onClick={() => openEditForm(beneficiary)}
                          aria-label={`Edit ${beneficiary.beneficiaryName}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn-table-icon danger"
                          onClick={() => handleDelete(beneficiary)}
                          aria-label={`Delete ${beneficiary.beneficiaryName}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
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
