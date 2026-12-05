import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Landmark, Lock, User } from 'lucide-react'
import {
  DEMO_CREDENTIALS,
  loginCustomer,
  validateLoginFields,
} from '../services/authService'

function Login({ onLoginSuccess }) {
  const navigate = useNavigate()
  const [customerId, setCustomerId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

  const handleFillDemo = () => {
    setCustomerId(DEMO_CREDENTIALS.customerId)
    setPassword(DEMO_CREDENTIALS.password)
    setFieldErrors({})
    setAuthError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setAuthError('')

    const errors = validateLoginFields({ customerId, password })
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      const session = await loginCustomer({ customerId, password })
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
            Enter your customer credentials to view your account summary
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
            <label htmlFor="customerId" className="form-label">
              Customer ID
            </label>
            <div className="input-wrapper">
              <span className="input-icon" aria-hidden="true">
                <User size={18} />
              </span>
              <input
                id="customerId"
                name="customerId"
                type="text"
                className={`form-input ${fieldErrors.customerId ? 'is-invalid' : ''}`}
                placeholder="e.g. CUST1001"
                autoComplete="username"
                value={customerId}
                onChange={handleCustomerIdChange}
                aria-invalid={Boolean(fieldErrors.customerId)}
                aria-describedby={fieldErrors.customerId ? 'customerId-error' : undefined}
                disabled={isSubmitting}
              />
            </div>
            {fieldErrors.customerId && (
              <span id="customerId-error" className="field-error" role="alert">
                {fieldErrors.customerId}
              </span>
            )}
          </div>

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
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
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
              <span id="password-error" className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Login to MyBank'}
          </button>
        </form>

        <div className="demo-box">
          <div className="demo-box-header">
            <span className="demo-box-title">Demo Customer Credentials</span>
            <button
              type="button"
              className="btn-demo-fill"
              onClick={handleFillDemo}
              disabled={isSubmitting}
            >
              Fill Demo
            </button>
          </div>
          <div className="demo-credentials">
            <span>Customer ID: {DEMO_CREDENTIALS.customerId}</span>
            <span>Password: {DEMO_CREDENTIALS.password}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Login
