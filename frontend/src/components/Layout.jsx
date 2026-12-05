import { Link, NavLink } from 'react-router-dom'
import { Landmark, LogOut, ShieldCheck, User } from 'lucide-react'

function Layout({ customer, onLogout, children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="header-left">
            <Link to={customer ? '/account-summary' : '/login'} className="brand-link">
              <span className="brand-icon" aria-hidden="true">
                <Landmark size={20} />
              </span>
              <span>MyBank</span>
            </Link>

            <nav className="header-nav" aria-label="Main navigation">
              {customer ? (
                <>
                  <NavLink
                    to="/account-summary"
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    Account Summary
                  </NavLink>
                  <NavLink
                    to="/beneficiaries"
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    Beneficiaries
                  </NavLink>
                  <NavLink
                    to="/fund-transfer"
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    Fund Transfer
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/register"
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'is-active' : ''}`
                    }
                  >
                    Register
                  </NavLink>
                </>
              )}
              <NavLink
                to="/bank-info"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                Bank Info &amp; Privacy
              </NavLink>
            </nav>
          </div>

          <div className="header-actions">
            {customer ? (
              <>
                <span className="header-user" title={`Customer ID: ${customer.customerId}`}>
                  <User size={15} aria-hidden="true" />
                  <span>
                    {customer.fullName} ({customer.customerId})
                  </span>
                </span>
                <button type="button" className="btn-logout" onClick={onLogout}>
                  <LogOut size={15} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <span className="header-badge">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>256-bit Encrypted Portal</span>
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <footer className="app-footer">
        <span>
          © {new Date().getFullYear()} MyBank Financial Services. All rights reserved.
        </span>
        {' • '}
        <Link to="/privacy-policy" className="inline-link">
          Privacy Policy
        </Link>
      </footer>
    </div>
  )
}

export default Layout
