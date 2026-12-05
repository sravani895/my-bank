import { Link } from 'react-router-dom'
import {
  Building2,
  Clock,
  FileCheck2,
  Landmark,
  Lock,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react'

function PublicBanking({ customer }) {
  return (
    <section className="account-page" aria-labelledby="public-banking-heading">
      <div className="account-banner">
        <div>
          <span className="banner-kicker">Public Banking Portal</span>
          <h1 id="public-banking-heading" className="account-greeting">
            Welcome to MyBank Digital Financial Services
          </h1>
          <p className="account-meta">
            Transparent digital banking, strict privacy controls, and OTP-protected
            transactions.
          </p>
        </div>

        <div className="banner-actions">
          {customer ? (
            <Link to="/account-summary" className="btn-banner-link">
              <span>Go to Account Summary</span>
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-banner-link">
                <span>Customer Login</span>
              </Link>
              <Link to="/register" className="btn-banner-link">
                <span>Open New Account</span>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="details-grid">
        <div className="detail-card">
          <div className="detail-label">
            <Landmark size={15} aria-hidden="true" /> Banking Products
          </div>
          <p className="public-card-text">
            MyBank offers zero-hassle <strong>Savings</strong> and{' '}
            <strong>Current</strong> accounts with personalized recommendations for
            Salaried, Business, Student, and Senior Citizen customers.
          </p>
        </div>

        <div className="detail-card">
          <div className="detail-label">
            <ShieldCheck size={15} aria-hidden="true" /> Security Architecture
          </div>
          <p className="public-card-text">
            Protected by bcrypt password hashing, JWT session expiration, inactive
            account lockouts, and mandatory OTP verification for every fund transfer.
          </p>
        </div>

        <div className="detail-card">
          <div className="detail-label">
            <Building2 size={15} aria-hidden="true" /> Registered Office
          </div>
          <p className="public-card-text">
            MyBank Tower, Bandra-Kurla Complex, Mumbai 400051 • IFSC Prefix:{' '}
            <code>MYBK000</code>
          </p>
        </div>

        <div className="detail-card">
          <div className="detail-label">
            <PhoneCall size={15} aria-hidden="true" /> 24×7 Customer Support
          </div>
          <p className="public-card-text">
            Helpline: 1800-102-6925 • Email: support@mybank.example.com
          </p>
        </div>
      </div>

      <article id="privacy-policy" className="transfer-card">
        <h2 className="section-title">
          <Lock
            size={18}
            aria-hidden="true"
            style={{ verticalAlign: 'text-bottom', marginRight: '0.45rem' }}
          />
          Privacy Policy &amp; Data Usage Notice
        </h2>
        <p className="section-subtitle" style={{ marginBottom: '1rem' }}>
          How MyBank collects, protects, and audits your banking data.
        </p>

        <div className="privacy-list">
          <div className="privacy-item">
            <FileCheck2 size={18} aria-hidden="true" />
            <div>
              <strong>Explicit Registration Consent</strong>
              <p>
                Customer accounts are only created after explicit data-usage consent
                is accepted during registration, with your consent timestamp stored
                securely.
              </p>
            </div>
          </div>

          <div className="privacy-item">
            <Clock size={18} aria-hidden="true" />
            <div>
              <strong>Data-Access Audit Logging</strong>
              <p>
                Sensitive actions — including sign-ins, account detail lookups,
                beneficiary updates, and fund transfers — are recorded in tamper-safe
                audit logs for security monitoring and regulatory compliance.
              </p>
            </div>
          </div>

          <div className="privacy-item">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <strong>Account Number Masking &amp; OTP Authorization</strong>
              <p>
                Account numbers are masked across user interfaces (showing only the
                last 4 digits), and all outbound fund transfers require single-use
                time-bound OTP verification.
              </p>
            </div>
          </div>
        </div>
      </article>
    </section>
  )
}

export default PublicBanking
