import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  Mail,
  User,
  UserPlus,
} from 'lucide-react'
import {
  registerCustomer,
  validateRegisterFields,
} from '../services/authService'

function Register({ onLoginSuccess }) {
  const navigate = useNavigate()
  const [customerId, setCustomerId] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState('Savings')
  const [persona, setPersona] = useState('Salaried')
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const errors = validateRegisterFields({
      customerId,
      fullName,
      email,
      password,
      consentAccepted,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const session = await registerCustomer({
        customerId,
        fullName,
        email,
        password,
        accountType,
        persona,
        consentAccepted,
      })
      onLoginSuccess?.(session)
      navigate('/account-summary', { replace: true })
    } catch (error) {
      setSubmitError(
        error.message || 'Registration failed. Please verify your details.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="login-container" aria-labelledby="register-heading">
      <div className="login-card" style={{ maxWidth: '500px' }}>
        <div className="login-header">
          <div className="login-logo-badge" aria-hidden="true">
            <Landmark size={26} />
          </div>
          <h1 id="register-heading" className="login-title">
            Create Your MyBank Account
          </h1>
          <p className="login-subtitle">
            Register securely with instant Savings or Current account setup
          </p>
        </div>

        {submitError && (
          <div className="alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="regCustomerId" className="form-label">
              Customer ID
            </label>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <UserPlus size={18} />
              </span>
              <input
                id="regCustomerId"
                type="text"
                className={`form-input ${fieldErrors.customerId ? 'is-invalid' : ''}`}
                placeholder="e.g. CUST1004"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value)
                  clearFieldError('customerId')
                }}
                disabled={isSubmitting}
              />
            </div>
            {fieldErrors.customerId && (
              <span className="field-error" role="alert">
                {fieldErrors.customerId}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="regFullName" className="form-label">
              Full Name
            </label>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <User size={18} />
              </span>
              <input
                id="regFullName"
                type="text"
                className={`form-input ${fieldErrors.fullName ? 'is-invalid' : ''}`}
                placeholder="e.g. Ananya Verma"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value)
                  clearFieldError('fullName')
                }}
                disabled={isSubmitting}
              />
            </div>
            {fieldErrors.fullName && (
              <span className="field-error" role="alert">
                {fieldErrors.fullName}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="regEmail" className="form-label">
              Email Address
            </label>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <Mail size={18} />
              </span>
              <input
                id="regEmail"
                type="email"
                className={`form-input ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  clearFieldError('email')
                }}
                disabled={isSubmitting}
              />
            </div>
            {fieldErrors.email && (
              <span className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="regPassword" className="form-label">
              Password
            </label>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <Lock size={18} />
              </span>
              <input
                id="regPassword"
                type={showPassword ? 'text' : 'password'}
                className={`form-input has-toggle ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearFieldError('password')
                }}
                disabled={isSubmitting}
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
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="regAccountType" className="form-label">
                Account Type
              </label>
              <select
                id="regAccountType"
                className="account-select"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="Savings">Savings Account</option>
                <option value="Current">Current Account</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="regPersona" className="form-label">
                Customer Profile
              </label>
              <select
                id="regPersona"
                className="account-select"
                value={persona}
                onChange={(e) => setPersona(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="Salaried">Salaried</option>
                <option value="Business">Business</option>
                <option value="Student">Student</option>
                <option value="Senior">Senior</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="consent-checkbox-label" htmlFor="regConsent">
              <input
                id="regConsent"
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => {
                  setConsentAccepted(e.target.checked)
                  clearFieldError('consentAccepted')
                }}
                disabled={isSubmitting}
              />
              <span>
                I consent to MyBank processing my personal and financial data in
                accordance with the{' '}
                <Link to="/privacy-policy" className="inline-link">
                  Privacy Policy &amp; Data Usage Notice
                </Link>
                .
              </span>
            </label>
            {fieldErrors.consentAccepted && (
              <span className="field-error" role="alert">
                {fieldErrors.consentAccepted}
              </span>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Register & Open Account'}
          </button>
        </form>

        <div className="auth-footer-links">
          <span>
            Already registered?{' '}
            <Link to="/login" className="inline-link">
              Sign in to MyBank
            </Link>
          </span>
        </div>
      </div>
    </section>
  )
}

export default Register
