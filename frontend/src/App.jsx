import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AccountDetails from './pages/AccountDetails'
import AccountSummary from './pages/AccountSummary'
import Beneficiaries from './pages/Beneficiaries'
import FundTransfer from './pages/FundTransfer'
import Login from './pages/Login'
import { clearSession, getStoredSession } from './services/authService'

function App() {
  const [session, setSession] = useState(() => getStoredSession())
  const customer = session?.customer || null

  const handleLoginSuccess = (newSession) => {
    setSession(newSession)
  }

  const handleCustomerUpdate = (updatedCustomer) => {
    setSession((prev) =>
      prev ? { ...prev, customer: updatedCustomer } : prev
    )
  }

  const handleLogout = () => {
    clearSession()
    setSession(null)
  }

  return (
    <BrowserRouter>
      <Layout customer={customer} onLogout={handleLogout}>
        <Routes>
          <Route
            path="/login"
            element={
              customer ? (
                <Navigate to="/account-summary" replace />
              ) : (
                <Login onLoginSuccess={handleLoginSuccess} />
              )
            }
          />
          <Route
            path="/account-summary"
            element={
              customer ? (
                <AccountSummary customer={customer} token={session?.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/account-details/:accountNumber"
            element={
              customer ? (
                <AccountDetails customer={customer} token={session?.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/account-details/:accountNumber/beneficiaries"
            element={
              customer ? (
                <Beneficiaries customer={customer} token={session?.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/beneficiaries"
            element={
              customer ? (
                <Beneficiaries customer={customer} token={session?.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/fund-transfer"
            element={
              customer ? (
                <FundTransfer
                  customer={customer}
                  token={session?.token}
                  onCustomerUpdate={handleCustomerUpdate}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route
            path="/account"
            element={
              <Navigate to={customer ? '/account-summary' : '/login'} replace />
            }
          />
          <Route
            path="*"
            element={
              <Navigate to={customer ? '/account-summary' : '/login'} replace />
            }
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
