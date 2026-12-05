import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  RefreshCw,
  Send,
} from 'lucide-react'
import {
  completeFundTransfer,
  getAccountSummary,
  requestTransferOtp,
  validateTransferFields,
} from '../services/authService'
import {
  formatAmountInput,
  formatCurrency,
  maskAccountNumber,
  parseAmountInput,
} from '../utils/formatters'

function FundTransfer({ customer, token, onCustomerUpdate }) {
  const [searchParams] = useSearchParams()
  const initialAccountParam = searchParams.get('account') || ''
  const initialBeneficiaryParam = searchParams.get('beneficiary') || ''

  const [accounts, setAccounts] = useState(() => customer?.accounts || [])
  const [sourceAccountNumber, setSourceAccountNumber] = useState(
    () => initialAccountParam || customer?.accounts?.[0]?.accountNumber || ''
  )
  const [destinationAccountNumber, setDestinationAccountNumber] = useState(
    () => initialBeneficiaryParam || ''
  )
  const [amount, setAmount] = useState('')
  const [remarks, setRemarks] = useState('')

  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [otpChallenge, setOtpChallenge] = useState(null)
  const [enteredOtp, setEnteredOtp] = useState('')
  const [otpError, setOtpError] = useState('')

  const [transferReceipt, setTransferReceipt] = useState(null)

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
      } catch (err) {
        if (!isCancelled) {
          setFormError(err.message || 'Unable to load accounts.')
        }
      }
    }

    loadAccounts()

    return () => {
      isCancelled = true
    }
  }, [customer?.customerId, token])

  if (!customer) return null

  const activeSourceAccount =
    accounts.find((acc) => acc.accountNumber === sourceAccountNumber) ||
    accounts[0] ||
    null

  const beneficiaries = activeSourceAccount?.beneficiaries || []
  const activeDestinationAccountNumber = beneficiaries.some(
    (b) => b.destinationAccountNumber === destinationAccountNumber
  )
    ? destinationAccountNumber
    : beneficiaries[0]?.destinationAccountNumber || ''

  const selectedBeneficiary =
    beneficiaries.find(
      (b) => b.destinationAccountNumber === activeDestinationAccountNumber
    ) || null

  const handleSourceAccountChange = (event) => {
    const nextSource = event.target.value
    setSourceAccountNumber(nextSource)
    setDestinationAccountNumber('')
    setFormError('')
    const nextAccount = accounts.find((acc) => acc.accountNumber === nextSource)
    const parsed = parseAmountInput(amount)
    if (
      nextAccount &&
      !Number.isNaN(parsed) &&
      parsed > nextAccount.availableBalance
    ) {
      setFieldErrors({
        amount: 'Insufficient available balance in the selected account.',
      })
    } else {
      setFieldErrors({})
    }
  }

  const handleRequestOtp = async (event) => {
    event.preventDefault()
    setFormError('')

    const errors = validateTransferFields({
      sourceAccountNumber: activeSourceAccount?.accountNumber,
      destinationAccountNumber: activeDestinationAccountNumber,
      amount,
      remarks,
      availableBalance: activeSourceAccount?.availableBalance,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const challenge = await requestTransferOtp({
        email: customer.email,
        customerId: customer.customerId,
        destinationAccountNumber: activeDestinationAccountNumber,
      })
      setOtpChallenge(challenge)
      setEnteredOtp('')
      setOtpError('')
    } catch (err) {
      setFormError(err.message || 'Unable to send OTP for transfer confirmation.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendOtp = async () => {
    setOtpError('')
    setIsSubmitting(true)
    try {
      const challenge = await requestTransferOtp({
        email: customer.email,
        customerId: customer.customerId,
        destinationAccountNumber: activeDestinationAccountNumber,
      })
      setOtpChallenge(challenge)
      setEnteredOtp('')
    } catch (err) {
      setOtpError(err.message || 'Unable to resend OTP.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmTransfer = async (event) => {
    event.preventDefault()
    setOtpError('')

    if (!enteredOtp.trim()) {
      setOtpError('Please enter the OTP to confirm the transfer.')
      return
    }

    setIsSubmitting(true)

    try {
      const result = await completeFundTransfer({
        customerId: customer.customerId,
        sourceAccountNumber: activeSourceAccount.accountNumber,
        destinationAccountNumber: activeDestinationAccountNumber,
        amount,
        remarks,
        enteredOtp,
        expectedOtp: otpChallenge?.otp,
        expiresAt: otpChallenge?.expiresAt,
        transactionRef: otpChallenge?.transactionRef,
        token,
      })

      if (result.updatedCustomer) {
        onCustomerUpdate?.(result.updatedCustomer)
        setAccounts(result.updatedCustomer.accounts || [])
      }

      setTransferReceipt(result)
      setOtpChallenge(null)
    } catch (err) {
      setOtpError(err.message || 'OTP validation failed. Transfer not completed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetTransfer = () => {
    setTransferReceipt(null)
    setOtpChallenge(null)
    setEnteredOtp('')
    setOtpError('')
    setAmount('')
    setRemarks('')
    setFieldErrors({})
    setFormError('')
  }

  return (
    <section className="account-page" aria-labelledby="fund-transfer-heading">
      <div className="back-links-row">
        <Link to="/account-summary" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Account Summary</span>
        </Link>
        {activeSourceAccount && (
          <Link
            to={`/account-details/${encodeURIComponent(
              activeSourceAccount.accountNumber
            )}`}
            className="back-link"
          >
            <span>View Source Account Details</span>
          </Link>
        )}
      </div>

      <div className="account-banner">
        <div>
          <span className="banner-kicker">Fund Transfer</span>
          <h1 id="fund-transfer-heading" className="account-greeting">
            Transfer Funds to Beneficiary
          </h1>
          <p className="account-meta">
            Protected by Email OTP Verification • {customer.email}
          </p>
        </div>

        {activeSourceAccount && (
          <div className="balance-box">
            <div className="balance-label">
              {activeSourceAccount.accountType} Available Balance
            </div>
            <div className="balance-amount">
              {formatCurrency(
                activeSourceAccount.availableBalance,
                activeSourceAccount.currency
              )}
            </div>
          </div>
        )}
      </div>

      {transferReceipt ? (
        <div className="transfer-card">
          <div className="alert-success" role="status">
            <CheckCircle2 size={20} aria-hidden="true" />
            <div>
              <strong>Fund Transfer Successful!</strong>
              <div>
                Transaction {transferReceipt.transactionId} completed on{' '}
                {transferReceipt.transactionDate}.
              </div>
            </div>
          </div>

          <div className="details-grid" style={{ marginTop: '1.25rem' }}>
            <div className="detail-card">
              <div className="detail-label">Beneficiary Name</div>
              <div className="detail-value">
                {transferReceipt.beneficiary.beneficiaryName}
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Destination Account Number</div>
              <div className="detail-value mono">
                {maskAccountNumber(
                  transferReceipt.beneficiary.destinationAccountNumber
                )}
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Transferred Amount</div>
              <div className="detail-value">
                {formatCurrency(
                  transferReceipt.amount,
                  transferReceipt.currency
                )}
              </div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Comments / Remarks</div>
              <div className="detail-value">{transferReceipt.remarks}</div>
            </div>

            <div className="detail-card">
              <div className="detail-label">Updated Source Balance</div>
              <div className="detail-value">
                {formatCurrency(
                  transferReceipt.updatedSourceBalance,
                  transferReceipt.currency
                )}
              </div>
            </div>
          </div>

          <div className="transfer-actions-row">
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto' }}
              onClick={handleResetTransfer}
            >
              Make Another Transfer
            </button>
            <Link
              to={`/account-details/${encodeURIComponent(
                transferReceipt.sourceAccountNumber
              )}`}
              className="btn-secondary"
            >
              View Updated Account Details
            </Link>
          </div>
        </div>
      ) : otpChallenge ? (
        <div className="transfer-card">
          <h2 className="section-title">Confirm Transfer with OTP</h2>
          <p className="section-subtitle" style={{ marginBottom: '1.25rem' }}>
            Enter the OTP sent to your registered email address ({otpChallenge.email})
            to authorize this transaction.
          </p>

          <div className="otp-review-box">
            <div className="summary-field">
              <span className="summary-field-label">From Account</span>
              <span className="summary-field-value mono">
                {activeSourceAccount?.accountType} —{' '}
                {maskAccountNumber(activeSourceAccount?.accountNumber)}
              </span>
            </div>
            <div className="summary-field">
              <span className="summary-field-label">Beneficiary Details</span>
              <span className="summary-field-value">
                {selectedBeneficiary?.beneficiaryName} (
                {maskAccountNumber(selectedBeneficiary?.destinationAccountNumber)})
              </span>
            </div>
            <div className="summary-field">
              <span className="summary-field-label">Transfer Amount</span>
              <span className="summary-field-balance">
                {formatCurrency(
                  parseAmountInput(amount),
                  activeSourceAccount?.currency
                )}
              </span>
            </div>
            <div className="summary-field">
              <span className="summary-field-label">Comments / Remarks</span>
              <span className="summary-field-value">{remarks.trim()}</span>
            </div>
          </div>

          {otpChallenge.isSimulated ? (
            <div className="demo-box" style={{ marginTop: '1rem' }}>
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
            <div className="demo-box" style={{ marginTop: '1rem' }}>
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
                  A 6-digit OTP has been emailed to <strong>{otpChallenge.email}</strong>.
                  Please check your inbox to authorize this transfer.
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

          {otpError && (
            <div className="alert-error" role="alert" style={{ marginTop: '1rem' }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{otpError}</span>
            </div>
          )}

          <form
            className="login-form"
            style={{ marginTop: '1.25rem' }}
            onSubmit={handleConfirmTransfer}
            noValidate
          >
            <div className="form-group">
              <label htmlFor="otpInput" className="form-label">
                Enter OTP
              </label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">
                  <KeyRound size={18} />
                </span>
                <input
                  id="otpInput"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  className={`form-input ${otpError ? 'is-invalid' : ''}`}
                  placeholder="Enter 6-digit OTP"
                  value={enteredOtp}
                  onChange={(event) => {
                    setEnteredOtp(event.target.value)
                    if (otpError) setOtpError('')
                  }}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="transfer-actions-row">
              <button
                type="submit"
                className="btn-primary"
                style={{ width: 'auto' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Validating OTP...' : 'Confirm & Complete Transfer'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResendOtp}
                disabled={isSubmitting}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Resend OTP</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setOtpChallenge(null)
                  setOtpError('')
                }}
                disabled={isSubmitting}
              >
                Edit Transfer Details
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="transfer-card">
          <h2 className="section-title">Transfer Details</h2>
          <p className="section-subtitle" style={{ marginBottom: '1.25rem' }}>
            Select a beneficiary, enter the transfer amount, and provide comments or
            remarks.
          </p>

          {formError && (
            <div className="alert-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleRequestOtp} noValidate>
            <div className="form-group">
              <label htmlFor="sourceAccount" className="form-label">
                From Account
              </label>
              <select
                id="sourceAccount"
                className="account-select"
                value={activeSourceAccount?.accountNumber || ''}
                onChange={handleSourceAccountChange}
                disabled={isSubmitting || accounts.length === 0}
              >
                {accounts.map((acc) => (
                  <option key={acc.accountNumber} value={acc.accountNumber}>
                    {acc.accountType} — {maskAccountNumber(acc.accountNumber)} (Balance:{' '}
                    {formatCurrency(acc.availableBalance, acc.currency)})
                  </option>
                ))}
              </select>
              {fieldErrors.sourceAccountNumber && (
                <span className="field-error" role="alert">
                  {fieldErrors.sourceAccountNumber}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="beneficiarySelect" className="form-label">
                Beneficiary Details
              </label>
              <select
                id="beneficiarySelect"
                className={`account-select ${
                  fieldErrors.destinationAccountNumber ? 'is-invalid' : ''
                }`}
                value={activeDestinationAccountNumber}
                onChange={(event) => {
                  setDestinationAccountNumber(event.target.value)
                  if (fieldErrors.destinationAccountNumber) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      destinationAccountNumber: '',
                    }))
                  }
                }}
                disabled={isSubmitting || beneficiaries.length === 0}
              >
                {beneficiaries.length === 0 ? (
                  <option value="">No beneficiaries available for this account</option>
                ) : (
                  beneficiaries.map((b) => (
                    <option key={b.id} value={b.destinationAccountNumber}>
                      {b.beneficiaryName} —{' '}
                      {maskAccountNumber(b.destinationAccountNumber)} ({b.bankName})
                    </option>
                  ))
                )}
              </select>
              {selectedBeneficiary && (
                <span className="field-hint">
                  Destination Account:{' '}
                  {maskAccountNumber(selectedBeneficiary.destinationAccountNumber)} •{' '}
                  {selectedBeneficiary.bankName}
                  {selectedBeneficiary.ifscCode
                    ? ` • IFSC: ${selectedBeneficiary.ifscCode}`
                    : ''}
                </span>
              )}
              {fieldErrors.destinationAccountNumber && (
                <span className="field-error" role="alert">
                  {fieldErrors.destinationAccountNumber}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="transferAmount" className="form-label">
                Amount ({activeSourceAccount?.currency || 'INR'})
              </label>
              <input
                id="transferAmount"
                name="amount"
                type="text"
                inputMode="decimal"
                className={`form-input no-icon ${
                  fieldErrors.amount ? 'is-invalid' : ''
                }`}
                placeholder="e.g. 1,000 or 10,000"
                value={amount}
                onChange={(event) => {
                  const nextValue = event.target.value
                  if (!/^[\d,]*(\.\d{0,2})?$/.test(nextValue)) {
                    return
                  }
                  setAmount(nextValue)
                  const parsed = parseAmountInput(nextValue)
                  if (
                    activeSourceAccount &&
                    !Number.isNaN(parsed) &&
                    parsed > activeSourceAccount.availableBalance
                  ) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      amount:
                        'Insufficient available balance in the selected account.',
                    }))
                  } else if (fieldErrors.amount) {
                    setFieldErrors((prev) => ({ ...prev, amount: '' }))
                  }
                }}
                onBlur={() => {
                  if (amount && !Number.isNaN(parseAmountInput(amount))) {
                    setAmount(formatAmountInput(amount))
                  }
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.amount && (
                <span className="field-error" role="alert">
                  {fieldErrors.amount}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="transferRemarks" className="form-label">
                Comments / Remarks
              </label>
              <input
                id="transferRemarks"
                name="remarks"
                type="text"
                maxLength={120}
                className={`form-input no-icon ${
                  fieldErrors.remarks ? 'is-invalid' : ''
                }`}
                placeholder="e.g. Monthly rent or invoice payment"
                value={remarks}
                onChange={(event) => {
                  setRemarks(event.target.value)
                  if (fieldErrors.remarks) {
                    setFieldErrors((prev) => ({ ...prev, remarks: '' }))
                  }
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.remarks && (
                <span className="field-error" role="alert">
                  {fieldErrors.remarks}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting || beneficiaries.length === 0}
            >
              <Send size={16} aria-hidden="true" />
              <span>
                {isSubmitting ? 'Sending OTP...' : 'Send OTP & Proceed to Confirm'}
              </span>
            </button>
          </form>
        </div>
      )}
    </section>
  )
}

export default FundTransfer
