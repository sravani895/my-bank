import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  User,
} from 'lucide-react'
import {
  loginCustomer,
  validateCustomerIdField,
  validatePasswordField,
  verifyCustomerId,
} from '../services/authService'

function Login({ onLoginSuccess }) {
  const navigate = useNavigate()
  const customerIdInputRef = useRef(null)
  const [customerId, setCustomerId] = useState('')
  const [verifiedCustomerId, setVerifiedCustomerId] = useState(null)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isCustomerVerified = Boolean(verifiedCustomerId)

  const handleCustomerIdChange = (event) => {
    const value = event.target.value
    setCustomerId(value)
    if (fieldErrors.customerId) {
      setFieldErrors((prev) => ({ ...prev, customerId: '' }))
    }
    if (authError) setAuthError('')
  }

  const handlePasswordChange = (event) => {
    const value = event.target.value
    setPassword(value)
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: '' }))
    }
    if (authError) setAuthError('')
  }

  const handleChangeCustomerId = () => {
    setVerifiedCustomerId(null)
    setPassword('')
    setShowPassword(false)
    setFieldErrors({})
    setAuthError('')
    setTimeout(() => {
      customerIdInputRef.current?.focus()
    }, 0)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setAuthError('')

    if (!isCustomerVerified) {
      const customerIdError = validateCustomerIdField(customerId)
      if (customerIdError) {
        setFieldErrors({ customerId: customerIdError })
        return
      }

      setFieldErrors({})
      setIsSubmitting(true)

      try {
        const result = await verifyCustomerId(customerId)
        setVerifiedCustomerId(result.customerId)
        setCustomerId(result.customerId)
      } catch (error) {
        if (
          error.isNetworkError ||
          error.code === 'ACCOUNT_INACTIVE' ||
          error.code === 'ACCOUNT_LOCKED' ||
          error.status === 403
        ) {
          setAuthError(error.message)
        } else {
          setFieldErrors({
            customerId:
              error.message || 'Invalid Customer ID. No customer account found.',
          })
        }
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    const passwordError = validatePasswordField(password)
    if (passwordError) {
      setFieldErrors({ password: passwordError })
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const session = await loginCustomer({
        customerId: verifiedCustomerId,
        password,
      })
      onLoginSuccess?.(session)
      navigate('/account-summary', { replace: true })
    } catch (error) {
      setAuthError(error.message || 'Invalid Customer ID or Password.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="login-container" aria-labelledby="login-heading">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo-badge" aria-hidden="true">
            <Landmark size={26} />
          </div>
          <h1 id="login-heading" className="login-title">
            Sign in to MyBank
          </h1>
          <p className="login-subtitle">
            {isCustomerVerified
              ? 'Customer ID verified. Enter your password to sign in'
              : 'Enter your Customer ID to verify and continue'}
          </p>
        </div>

        {authError && (
          <div className="alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="customerId" className="form-label">
                Customer ID
              </label>
              {isCustomerVerified && (
                <div className="verified-id-actions">
                  <span className="verified-id-badge">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Verified
                  </span>
                  <button
                    type="button"
                    className="btn-change-id"
                    onClick={handleChangeCustomerId}
                    disabled={isSubmitting}
                  >
                    Change
                  </button>
                </div>
              )}
            </div>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <User size={18} />
              </span>
              <input
                ref={customerIdInputRef}
                id="customerId"
                name="customerId"
                type="text"
                className={`form-input ${fieldErrors.customerId ? 'is-invalid' : ''} ${isCustomerVerified ? 'is-verified' : ''}`}
                placeholder="e.g. CUST1001"
                autoComplete="username"
                value={customerId}
                onChange={handleCustomerIdChange}
                aria-invalid={Boolean(fieldErrors.customerId)}
                aria-describedby={
                  fieldErrors.customerId ? 'customerId-error' : undefined
                }
                readOnly={isCustomerVerified}
                disabled={isSubmitting}
                autoFocus={!isCustomerVerified}
              />
            </div>
            {fieldErrors.customerId && (
              <span id="customerId-error" className="field-error" role="alert">
                {fieldErrors.customerId}
              </span>
            )}
          </div>

          {isCustomerVerified && (
            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">
                  <Lock size={18} />
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input has-toggle ${fieldErrors.password ? 'is-invalid' : ''}`}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={handlePasswordChange}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? 'password-error' : undefined
                  }
                  disabled={isSubmitting}
                  autoFocus
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isSubmitting}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span id="password-error" className="field-error" role="alert">
                  {fieldErrors.password}
                </span>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isCustomerVerified ? (
              isSubmitting ? (
                'Signing in...'
              ) : (
                'Login to MyBank'
              )
            ) : isSubmitting ? (
              'Verifying Customer ID...'
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="auth-footer-links">
          <span>
            New to MyBank?{' '}
            <Link to="/register" className="inline-link">
              Register &amp; Open Account
            </Link>
          </span>
          <span>
            <Link to="/bank-info" className="inline-link">
              Bank Information &amp; Privacy Policy
            </Link>
          </span>
        </div>
      </div>
    </section>
  )
}

export default Login
