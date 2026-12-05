import axios from 'axios'
import { parseAmountInput } from '../utils/formatters'

const SESSION_STORAGE_KEY = 'mybank_customer_session'
const DEMO_DB_STORAGE_KEY = 'mybank_accounts_db_v1'
const CUSTOMER_ID_PATTERN = /^[A-Za-z0-9_-]{4,20}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PERSONA_PRODUCTS = {
  Salaried: [
    {
      id: 'PROD-SAL-1',
      name: 'Salary Advantage Overdraft',
      category: 'Credit Line',
      highlight: 'Up to 3x monthly salary instant buffer at 0% setup fee',
    },
    {
      id: 'PROD-SAL-2',
      name: 'Tax-Saver 5-Year Fixed Deposit',
      category: 'Wealth',
      highlight: 'Section 80C eligible with 7.40% p.a. guaranteed return',
    },
  ],
  Business: [
    {
      id: 'PROD-BUS-1',
      name: 'Smart Current Sweep Account',
      category: 'Treasury',
      highlight: 'Auto-sweep idle current balance into high-yield overnight FD',
    },
    {
      id: 'PROD-BUS-2',
      name: 'MSME Working Capital Line',
      category: 'Business Credit',
      highlight: 'Collateral-free revolving credit up to INR 25 Lakhs',
    },
  ],
  Student: [
    {
      id: 'PROD-STU-1',
      name: 'Campus Zero-Balance Savings',
      category: 'Savings',
      highlight: 'No minimum balance penalty + free virtual debit card',
    },
  ],
  Senior: [
    {
      id: 'PROD-SEN-1',
      name: 'Senior Citizen 8.25% Term Deposit',
      category: 'Fixed Deposit',
      highlight: '+0.75% extra annual interest with monthly payout option',
    },
  ],
  Standard: [
    {
      id: 'PROD-STD-1',
      name: 'High-Yield Digital Savings',
      category: 'Savings',
      highlight: 'Up to 6.50% p.a. quarterly interest on balances above INR 1L',
    },
    {
      id: 'PROD-STD-2',
      name: 'MyBank Rewards Credit Card',
      category: 'Cards',
      highlight: '2% cashback on utility bills and online spends',
    },
  ],
}

const INITIAL_DEMO_CUSTOMERS = [
  {
    customerId: 'CUST1001',
    password: 'Password@123',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'Active',
    persona: 'Salaried',
    consentAccepted: true,
    upcomingTransactions: [
      { id: 'UP1001', accountNumber: '4092 8810 3471', title: 'Mutual Fund Monthly SIP', category: 'Investment', amount: 15000, dueDate: '2026-12-10', transactionType: 'DR' },
      { id: 'UP1002', accountNumber: '4092 8810 3471', title: 'Electricity Bill AutoPay', category: 'Utilities', amount: 3450, dueDate: '2026-12-14', transactionType: 'DR' },
    ],
    accounts: [
      {
        accountNumber: '4092 8810 3471',
        accountHolderName: 'Aarav Sharma',
        accountType: 'Savings',
        availableBalance: 248750.5,
        currency: 'INR',
        accountCreationDate: '2021-06-15',
        branch: 'Mumbai Main Branch',
        ifscCode: 'MYBK0001042',
        status: 'Active',
        transactions: [
          { id: 'TXN9012', accountNumber: '4092 8810 3471', amount: 115000.0, remarks: 'Salary Credit - TechCorp', transactionDate: '2026-12-04', transactionType: 'CR' },
          { id: 'TXN9011', accountNumber: '4092 8810 3471', amount: 3420.0, remarks: 'Electricity Bill AutoPay', transactionDate: '2026-12-02', transactionType: 'DR' },
          { id: 'TXN9010', accountNumber: '4092 8810 3471', amount: 1850.5, remarks: 'UPI Transfer - FreshMart', transactionDate: '2026-11-29', transactionType: 'DR' },
          { id: 'TXN9009', accountNumber: '4092 8810 3471', amount: 1425.0, remarks: 'Quarterly Interest Credit', transactionDate: '2026-11-25', transactionType: 'CR' },
          { id: 'TXN9008', accountNumber: '4092 8810 3471', amount: 12500.0, remarks: 'NEFT Transfer - Rent', transactionDate: '2026-11-20', transactionType: 'DR' },
          { id: 'TXN9007', accountNumber: '4092 8810 3471', amount: 4200.0, remarks: 'Online Shopping - MetroMart', transactionDate: '2026-11-18', transactionType: 'DR' },
          { id: 'TXN9006', accountNumber: '4092 8810 3471', amount: 8500.0, remarks: 'Freelance Consulting Fee', transactionDate: '2026-11-15', transactionType: 'CR' },
          { id: 'TXN9005', accountNumber: '4092 8810 3471', amount: 699.0, remarks: 'Mobile Postpaid Bill', transactionDate: '2026-11-12', transactionType: 'DR' },
          { id: 'TXN9004', accountNumber: '4092 8810 3471', amount: 2300.0, remarks: 'Fuel Station POS', transactionDate: '2026-11-09', transactionType: 'DR' },
          { id: 'TXN9003', accountNumber: '4092 8810 3471', amount: 15000.0, remarks: 'Mutual Fund SIP', transactionDate: '2026-11-05', transactionType: 'DR' },
          { id: 'TXN9002', accountNumber: '4092 8810 3471', amount: 115000.0, remarks: 'Salary Credit - TechCorp', transactionDate: '2026-11-01', transactionType: 'CR' },
          { id: 'TXN9001', accountNumber: '4092 8810 3471', amount: 1200.0, remarks: 'ATM Cash Withdrawal', transactionDate: '2026-10-28', transactionType: 'DR' },
        ],
        beneficiaries: [
          { id: 'BEN100', destinationAccountNumber: '5184 2209 7612', beneficiaryName: 'Priya Nair', bankName: 'MyBank' },
          { id: 'BEN101', destinationAccountNumber: '6201 4489 1023', beneficiaryName: 'Rohan Kulkarni', bankName: 'MyBank' },
          { id: 'BEN102', destinationAccountNumber: '7745 1902 8834', beneficiaryName: 'Meera Iyer', bankName: 'HDFC Bank' },
          { id: 'BEN103', destinationAccountNumber: '3390 5512 6401', beneficiaryName: 'Ananya Verma', bankName: 'ICICI Bank' },
          { id: 'BEN104', destinationAccountNumber: '9108 2345 7710', beneficiaryName: 'Vikram Patel', bankName: 'SBI' },
        ],
      },
      {
        accountNumber: '4092 9904 1185',
        accountHolderName: 'Aarav Sharma',
        accountType: 'Current',
        availableBalance: 512400.0,
        currency: 'INR',
        accountCreationDate: '2023-03-10',
        branch: 'Mumbai Main Branch',
        ifscCode: 'MYBK0001042',
        status: 'Active',
        transactions: [
          { id: 'TXN9104', accountNumber: '4092 9904 1185', amount: 185000.0, remarks: 'Vendor Settlement #209', transactionDate: '2026-12-03', transactionType: 'CR' },
          { id: 'TXN9103', accountNumber: '4092 9904 1185', amount: 45000.0, remarks: 'Office Lease Transfer', transactionDate: '2026-12-01', transactionType: 'DR' },
          { id: 'TXN9102', accountNumber: '4092 9904 1185', amount: 64500.0, remarks: 'Client Retainer - Apex Ltd', transactionDate: '2026-11-24', transactionType: 'CR' },
          { id: 'TXN9101', accountNumber: '4092 9904 1185', amount: 18200.0, remarks: 'Cloud Hosting Invoice', transactionDate: '2026-11-19', transactionType: 'DR' },
        ],
        beneficiaries: [
          { id: 'BEN200', destinationAccountNumber: '5184 3310 9044', beneficiaryName: 'Priya Nair (Savings)', bankName: 'MyBank' },
          { id: 'BEN201', destinationAccountNumber: '8820 4100 9912', beneficiaryName: 'Apex Cloud Solutions Pvt Ltd', bankName: 'Axis Bank' },
          { id: 'BEN202', destinationAccountNumber: '5519 7004 2281', beneficiaryName: 'Metro Commercial Estates', bankName: 'MyBank' },
        ],
      },
    ],
  },
  {
    customerId: 'CUST1002',
    password: 'MyBank@2026',
    fullName: 'Priya Nair',
    email: 'priya.nair@example.com',
    status: 'Active',
    persona: 'Business',
    consentAccepted: true,
    upcomingTransactions: [
      { id: 'UP2001', accountNumber: '5184 2209 7612', title: 'Studio Lease Auto-Debit', category: 'Rent', amount: 24000, dueDate: '2026-12-10', transactionType: 'DR' },
    ],
    accounts: [
      {
        accountNumber: '5184 2209 7612',
        accountHolderName: 'Priya Nair',
        accountType: 'Current',
        availableBalance: 86420.0,
        currency: 'INR',
        accountCreationDate: '2022-09-22',
        branch: 'Bengaluru Indiranagar',
        ifscCode: 'MYBK0002088',
        status: 'Active',
        transactions: [
          { id: 'TXN8841', accountNumber: '5184 2209 7612', amount: 42000.0, remarks: 'Client Invoice #412', transactionDate: '2026-12-03', transactionType: 'CR' },
          { id: 'TXN8840', accountNumber: '5184 2209 7612', amount: 24000.0, remarks: 'Studio Rent Payment', transactionDate: '2026-12-01', transactionType: 'DR' },
          { id: 'TXN8839', accountNumber: '5184 2209 7612', amount: 999.0, remarks: 'Broadband Recharge', transactionDate: '2026-11-27', transactionType: 'DR' },
        ],
        beneficiaries: [
          { id: 'BEN300', destinationAccountNumber: '4092 8810 3471', beneficiaryName: 'Aarav Sharma', bankName: 'MyBank' },
          { id: 'BEN301', destinationAccountNumber: '4412 8890 1120', beneficiaryName: 'Karthik Menon', bankName: 'Kotak Mahindra' },
          { id: 'BEN302', destinationAccountNumber: '7102 3349 5567', beneficiaryName: 'Indiranagar Workspace LLP', bankName: 'MyBank' },
        ],
      },
      {
        accountNumber: '5184 3310 9044',
        accountHolderName: 'Priya Nair',
        accountType: 'Savings',
        availableBalance: 145300.75,
        currency: 'INR',
        accountCreationDate: '2020-01-18',
        branch: 'Bengaluru Indiranagar',
        ifscCode: 'MYBK0002088',
        status: 'Active',
        transactions: [
          { id: 'TXN8812', accountNumber: '5184 3310 9044', amount: 980.75, remarks: 'Savings Interest Credit', transactionDate: '2026-11-30', transactionType: 'CR' },
          { id: 'TXN8811', accountNumber: '5184 3310 9044', amount: 12000.0, remarks: 'Transfer from Current A/C', transactionDate: '2026-11-21', transactionType: 'CR' },
        ],
        beneficiaries: [
          { id: 'BEN401', destinationAccountNumber: '5184 2209 7612', beneficiaryName: 'Priya Nair (Current)', bankName: 'MyBank' },
          { id: 'BEN402', destinationAccountNumber: '6091 7743 2109', beneficiaryName: 'Lakshmi Nair', bankName: 'SBI' },
        ],
      },
    ],
  },
  {
    customerId: 'CUST1003',
    password: 'Inactive@2026',
    fullName: 'Rohan Kulkarni',
    email: 'rohan.kulkarni@example.com',
    status: 'Inactive',
    persona: 'Standard',
    consentAccepted: true,
    upcomingTransactions: [],
    accounts: [
      {
        accountNumber: '6201 4489 1023',
        accountHolderName: 'Rohan Kulkarni',
        accountType: 'Savings',
        availableBalance: 32500.0,
        currency: 'INR',
        accountCreationDate: '2019-07-04',
        branch: 'Pune FC Road',
        ifscCode: 'MYBK0003011',
        status: 'Inactive',
        transactions: [],
        beneficiaries: [],
      },
    ],
  },
]

export const DEMO_CREDENTIALS = {
  customerId: INITIAL_DEMO_CUSTOMERS[0].customerId,
  password: INITIAL_DEMO_CUSTOMERS[0].password,
}

function handleApiError(error, fallbackMessage) {
  const status = error?.response?.status
  const code = error?.response?.data?.code
  if (
    (status === 401 && code !== 'INVALID_PROFILE_PASSWORD') ||
    code === 'ACCOUNT_INACTIVE' ||
    code === 'ACCOUNT_LOCKED'
  ) {
    clearSession()
    window.dispatchEvent(new CustomEvent('mybank:session-expired'))
  }
  const message = error?.response?.data?.message || fallbackMessage
  throw new Error(message, { cause: error })
}

function loadDemoDatabase() {
  try {
    const raw = localStorage.getItem(DEMO_DB_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Fallback to initial seed data
  }
  const seeded = structuredClone(INITIAL_DEMO_CUSTOMERS)
  saveDemoDatabase(seeded)
  return seeded
}

function saveDemoDatabase(customers) {
  localStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(customers))
}

export function validateCustomerIdField(customerId) {
  const trimmedCustomerId = String(customerId || '').trim()
  if (!trimmedCustomerId) {
    return 'Customer ID is required.'
  }
  if (!CUSTOMER_ID_PATTERN.test(trimmedCustomerId)) {
    return 'Customer ID must be 4–20 alphanumeric characters.'
  }
  return ''
}

export function validatePasswordField(password) {
  if (!password) {
    return 'Password is required.'
  }
  if (password.length < 6) {
    return 'Password must be at least 6 characters.'
  }
  return ''
}

export function validateLoginFields({ customerId, password }) {
  const errors = {}
  const customerIdError = validateCustomerIdField(customerId)
  if (customerIdError) {
    errors.customerId = customerIdError
  }

  const passwordError = validatePasswordField(password)
  if (passwordError) {
    errors.password = passwordError
  }

  return errors
}

export function validateRegisterFields({
  customerId,
  fullName,
  email,
  password,
  consentAccepted,
}) {
  const errors = validateLoginFields({ customerId, password })

  if (!fullName || fullName.trim().length < 2) {
    errors.fullName = 'Full name is required (at least 2 characters).'
  }

  if (!email || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!consentAccepted) {
    errors.consentAccepted =
      'You must consent to MyBank data usage and privacy policy to register.'
  }

  return errors
}

export function validateTransferFields({
  sourceAccountNumber,
  destinationAccountNumber,
  amount,
  remarks,
  availableBalance,
}) {
  const errors = {}

  if (!sourceAccountNumber) {
    errors.sourceAccountNumber = 'Please select a source account.'
  }

  if (!destinationAccountNumber) {
    errors.destinationAccountNumber = 'Please select a beneficiary.'
  }

  const numericAmount = parseAmountInput(amount)
  if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
    errors.amount = 'Please enter a valid transfer amount greater than 0.'
  } else if (
    typeof availableBalance === 'number' &&
    numericAmount > availableBalance
  ) {
    errors.amount = 'Insufficient available balance in the selected account.'
  }

  if (!remarks || !remarks.trim()) {
    errors.remarks = 'Comments / Remarks are required.'
  } else if (remarks.trim().length > 120) {
    errors.remarks = 'Comments / Remarks must be 120 characters or fewer.'
  }

  return errors
}

function sanitizeCustomer(customer) {
  const safeCustomer = { ...customer }
  delete safeCustomer.password
  return safeCustomer
}

function filterTransactionsByDate(transactions = [], from, to) {
  const fromStr = String(from || '').trim()
  const toStr = String(to || '').trim()
  return transactions.filter((tx) => {
    const date = String(tx.transactionDate || '')
    if (fromStr && date < fromStr) return false
    if (toStr && date > toStr) return false
    return true
  })
}

function getLastTenTransactions(transactions = [], from, to) {
  return filterTransactionsByDate(transactions, from, to)
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
    .slice(0, 10)
}

function findDemoCustomer(customers, customerId) {
  const matchedCustomer = customers.find(
    (customer) => customer.customerId.toLowerCase() === customerId?.toLowerCase()
  )
  if (!matchedCustomer) {
    throw new Error('Customer record could not be found.')
  }
  return matchedCustomer
}

function findDemoAccount(customers, { customerId, accountNumber }) {
  const matchedCustomer = findDemoCustomer(customers, customerId)
  const matchedAccount = matchedCustomer.accounts.find(
    (account) => account.accountNumber === accountNumber
  )

  if (!matchedAccount) {
    throw new Error('Account details could not be found for the selected account.')
  }

  return { matchedCustomer, matchedAccount }
}

export async function registerCustomer({
  customerId,
  fullName,
  email,
  password,
  accountType = 'Savings',
  persona = 'Standard',
  consentAccepted = false,
}) {
  const trimmedCustomerId = customerId.trim().toUpperCase()
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.post(`${apiBaseUrl}/api/auth/register`, {
        customerId: trimmedCustomerId,
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        accountType,
        persona,
        consentAccepted,
      })
      const session = response.data
      saveSession(session)
      return session
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Registration failed. Please check your details and try again.'
      throw new Error(message, { cause: error })
    }
  }

  const customers = loadDemoDatabase()
  if (
    customers.some(
      (c) => c.customerId.toLowerCase() === trimmedCustomerId.toLowerCase()
    )
  ) {
    throw new Error('Customer ID is already registered. Please sign in instead.')
  }

  const accountNumber = `4092 ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(1000 + Math.random() * 9000)}`
  const today = new Date().toISOString().slice(0, 10)
  const newCustomer = {
    customerId: trimmedCustomerId,
    password,
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    status: 'Active',
    persona,
    consentAccepted: true,
    upcomingTransactions: [],
    accounts: [
      {
        accountNumber,
        accountHolderName: fullName.trim(),
        accountType,
        availableBalance: 25000,
        currency: 'INR',
        accountCreationDate: today,
        branch: 'Digital Banking Branch',
        ifscCode: 'MYBK0001001',
        status: 'Active',
        transactions: [
          {
            id: `TXN${Math.floor(10000 + Math.random() * 90000)}`,
            accountNumber,
            amount: 25000,
            remarks: 'Welcome Opening Deposit',
            transactionDate: today,
            transactionType: 'CR',
          },
        ],
        beneficiaries: [],
      },
    ],
  }

  customers.push(newCustomer)
  saveDemoDatabase(customers)

  const session = {
    token: `mybank-session-${newCustomer.customerId}`,
    customer: sanitizeCustomer(newCustomer),
  }
  saveSession(session)
  return session
}

function getDemoInactiveAccountError(customer) {
  if (!customer) return null

  if (customer.status === 'Locked') {
    const lockedError = new Error(
      'Your account is locked. Please contact customer support.'
    )
    lockedError.code = 'ACCOUNT_LOCKED'
    lockedError.status = 403
    return lockedError
  }

  const isCustomerInactive =
    customer.status && customer.status !== 'Active'
  const hasActiveAccount = (customer.accounts || []).some(
    (account) => account.status === 'Active'
  )

  if (isCustomerInactive || !hasActiveAccount) {
    const inactiveError = new Error(
      'Your account is inactive. Login is not allowed. Please contact customer support to reactivate your account.'
    )
    inactiveError.code = 'ACCOUNT_INACTIVE'
    inactiveError.status = 403
    return inactiveError
  }

  return null
}

export async function verifyCustomerId(customerId) {
  const trimmedCustomerId = String(customerId || '').trim()
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/auth/verify-customer`,
        {
          customerId: trimmedCustomerId,
        }
      )
      return response.data
    } catch (error) {
      if (!error.response) {
        const networkError = new Error(
          'Unable to connect to authentication server. Please try again.',
          { cause: error }
        )
        networkError.isNetworkError = true
        throw networkError
      }
      const message =
        error.response?.data?.message ||
        'Invalid Customer ID. No customer account found.'
      const apiError = new Error(message, { cause: error })
      apiError.code = error.response?.data?.code
      apiError.status = error.response?.status
      throw apiError
    }
  }

  const customers = loadDemoDatabase()
  const matchedCustomer = customers.find(
    (customer) =>
      customer.customerId.toLowerCase() === trimmedCustomerId.toLowerCase()
  )

  if (!matchedCustomer) {
    throw new Error('Invalid Customer ID. No customer account found.')
  }

  const inactiveError = getDemoInactiveAccountError(matchedCustomer)
  if (inactiveError) {
    throw inactiveError
  }

  return {
    verified: true,
    customerId: matchedCustomer.customerId,
  }
}

export async function loginCustomer({ customerId, password }) {
  const trimmedCustomerId = customerId.trim()
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.post(`${apiBaseUrl}/api/auth/login`, {
        customerId: trimmedCustomerId,
        password,
      })
      const session = response.data
      saveSession(session)
      return session
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Invalid Customer ID or Password. Please try again.'
      throw new Error(message, { cause: error })
    }
  }

  const customers = loadDemoDatabase()
  const matchedCustomer = customers.find(
    (customer) =>
      customer.customerId.toLowerCase() === trimmedCustomerId.toLowerCase() &&
      customer.password === password
  )

  if (!matchedCustomer) {
    throw new Error('Invalid Customer ID or Password. Please try again.')
  }

  const inactiveError = getDemoInactiveAccountError(matchedCustomer)
  if (inactiveError) {
    throw inactiveError
  }

  const session = {
    token: `mybank-session-${matchedCustomer.customerId}`,
    customer: sanitizeCustomer(matchedCustomer),
  }

  saveSession(session)
  return session
}

export async function getAccountSummary({ customerId, from, to, token }) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(`${apiBaseUrl}/api/accounts/summary`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        params: { customerId, from: from || undefined, to: to || undefined },
      })
      return response.data
    } catch (error) {
      handleApiError(
        error,
        'Unable to retrieve account summary. Please try again.'
      )
    }
  }

  const customers = loadDemoDatabase()
  const matchedCustomer = findDemoCustomer(customers, customerId)
  const safeCustomer = sanitizeCustomer(matchedCustomer)
  const allTx = (safeCustomer.accounts || []).flatMap(
    (acc) => acc.transactions || []
  )

  return {
    customerId: safeCustomer.customerId,
    fullName: safeCustomer.fullName,
    email: safeCustomer.email,
    status: safeCustomer.status || 'Active',
    persona: safeCustomer.persona || 'Standard',
    accounts: safeCustomer.accounts,
    upcomingTransactions: safeCustomer.upcomingTransactions || [],
    recentTransactions: getLastTenTransactions(allTx, from, to),
    personalizedProducts:
      PERSONA_PRODUCTS[safeCustomer.persona || 'Standard'] ||
      PERSONA_PRODUCTS.Standard,
  }
}

export async function getCustomerTransactions({
  customerId,
  accountNumber,
  from,
  to,
  limit = 10,
  token,
}) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(
        `${apiBaseUrl}/api/accounts/transactions`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: {
            customerId,
            accountNumber: accountNumber || undefined,
            from: from || undefined,
            to: to || undefined,
            limit,
          },
        }
      )
      return response.data
    } catch (error) {
      handleApiError(error, 'Unable to retrieve transactions.')
    }
  }

  const customers = loadDemoDatabase()
  const matchedCustomer = findDemoCustomer(customers, customerId)
  const allTx = (matchedCustomer.accounts || [])
    .filter((acc) => !accountNumber || acc.accountNumber === accountNumber)
    .flatMap((acc) => acc.transactions || [])

  return {
    customerId: matchedCustomer.customerId,
    transactions: getLastTenTransactions(allTx, from, to).slice(0, limit),
  }
}

export async function getAccountDetails({
  customerId,
  accountNumber,
  from,
  to,
  token,
}) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: { customerId, from: from || undefined, to: to || undefined },
        }
      )
      const data = response.data
      return {
        ...data,
        transactions: getLastTenTransactions(data.transactions, from, to),
      }
    } catch (error) {
      handleApiError(
        error,
        'Unable to retrieve account details. Please try again.'
      )
    }
  }

  const customers = loadDemoDatabase()
  const { matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })

  return {
    ...matchedAccount,
    transactions: getLastTenTransactions(matchedAccount.transactions, from, to),
  }
}

export async function getBeneficiaries({ customerId, accountNumber, token }) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}/beneficiaries`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: { customerId },
        }
      )
      return response.data
    } catch (error) {
      handleApiError(
        error,
        'Unable to retrieve beneficiaries. Please try again.'
      )
    }
  }

  const customers = loadDemoDatabase()
  const { matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })

  return {
    accountNumber: matchedAccount.accountNumber,
    accountType: matchedAccount.accountType,
    accountHolderName: matchedAccount.accountHolderName,
    beneficiaries: matchedAccount.beneficiaries || [],
  }
}

function validateOtpInputs({ enteredOtp, expectedOtp, expiresAt }) {
  const trimmedOtp = String(enteredOtp || '').trim()
  if (!trimmedOtp) {
    throw new Error('Please enter the OTP sent to your email.')
  }
  if (expiresAt && Date.now() > expiresAt) {
    throw new Error('OTP has expired. Please request a new OTP.')
  }
  if (expectedOtp && trimmedOtp !== String(expectedOtp).trim()) {
    throw new Error(
      'Invalid OTP. The entered OTP does not match this request.'
    )
  }
  return trimmedOtp
}

export async function addBeneficiary({
  customerId,
  accountNumber,
  beneficiaryName,
  destinationAccountNumber,
  bankName,
  ifscCode,
  enteredOtp,
  expectedOtp,
  expiresAt,
  transactionRef,
  token,
}) {
  const trimmedOtp = validateOtpInputs({
    enteredOtp,
    expectedOtp,
    expiresAt,
  })
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}/beneficiaries`,
        {
          customerId,
          beneficiaryName: beneficiaryName.trim(),
          destinationAccountNumber: destinationAccountNumber.trim(),
          bankName: (bankName || 'MyBank').trim(),
          ifscCode: String(ifscCode || '').trim().toUpperCase(),
          otp: trimmedOtp,
          transactionRef,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      )
      return response.data
    } catch (error) {
      handleApiError(error, 'Unable to add beneficiary. Please try again.')
    }
  }

  const customers = loadDemoDatabase()
  const { matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })

  for (const cust of customers) {
    const targetAcc = (cust.accounts || []).find(
      (a) => a.accountNumber === destinationAccountNumber.trim()
    )
    if (targetAcc && (cust.status !== 'Active' || targetAcc.status !== 'Active')) {
      throw new Error('Cannot add an inactive account as a beneficiary.')
    }
  }

  const newBen = {
    id: `BEN${Math.floor(1000 + Math.random() * 9000)}`,
    beneficiaryName: beneficiaryName.trim(),
    destinationAccountNumber: destinationAccountNumber.trim(),
    bankName: (bankName || 'MyBank').trim(),
    ifscCode: String(ifscCode || '').trim().toUpperCase(),
  }
  matchedAccount.beneficiaries = [
    ...(matchedAccount.beneficiaries || []),
    newBen,
  ]
  saveDemoDatabase(customers)
  return {
    accountNumber: matchedAccount.accountNumber,
    beneficiary: newBen,
    beneficiaries: matchedAccount.beneficiaries,
  }
}

export async function updateBeneficiary({
  customerId,
  accountNumber,
  beneficiaryId,
  beneficiaryName,
  destinationAccountNumber,
  bankName,
  ifscCode,
  password,
  token,
}) {
  const profilePassword = String(password ?? '')
  if (!profilePassword) {
    throw new Error('Profile password is required to update a beneficiary.')
  }

  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.patch(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}/beneficiaries/${encodeURIComponent(beneficiaryId)}`,
        {
          customerId,
          beneficiaryName: beneficiaryName.trim(),
          destinationAccountNumber: destinationAccountNumber.trim(),
          bankName: (bankName || 'MyBank').trim(),
          ifscCode: String(ifscCode || '').trim().toUpperCase(),
          password: profilePassword,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      )
      return response.data
    } catch (error) {
      handleApiError(error, 'Unable to update beneficiary. Please try again.')
    }
  }

  const customers = loadDemoDatabase()
  const { matchedCustomer, matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })
  if (matchedCustomer.password !== profilePassword) {
    throw new Error('Invalid profile password. Please try again.')
  }
  matchedAccount.beneficiaries = (matchedAccount.beneficiaries || []).map(
    (b) =>
      b.id === beneficiaryId
        ? {
            ...b,
            beneficiaryName: beneficiaryName.trim(),
            destinationAccountNumber: destinationAccountNumber.trim(),
            bankName: (bankName || 'MyBank').trim(),
            ifscCode: String(ifscCode || '').trim().toUpperCase(),
          }
        : b
  )
  saveDemoDatabase(customers)
  return {
    accountNumber: matchedAccount.accountNumber,
    beneficiaries: matchedAccount.beneficiaries,
  }
}

export async function deleteBeneficiary({
  customerId,
  accountNumber,
  beneficiaryId,
  token,
}) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.delete(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}/beneficiaries/${encodeURIComponent(beneficiaryId)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: { customerId },
        }
      )
      return response.data
    } catch (error) {
      handleApiError(error, 'Unable to delete beneficiary. Please try again.')
    }
  }

  const customers = loadDemoDatabase()
  const { matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })
  matchedAccount.beneficiaries = (matchedAccount.beneficiaries || []).filter(
    (b) => b.id !== beneficiaryId
  )
  saveDemoDatabase(customers)
  return {
    accountNumber: matchedAccount.accountNumber,
    beneficiaries: matchedAccount.beneficiaries,
  }
}

export async function getAuditLogs({ token }) {
  const apiBaseUrl = import.meta.env.VITE_API_URL
  if (!apiBaseUrl) {
    return { logs: [] }
  }
  try {
    const response = await axios.get(`${apiBaseUrl}/api/audit-logs`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    return response.data
  } catch (error) {
    handleApiError(error, 'Unable to load data access audit logs.')
  }
}

function assertDemoDestinationActive(customers, destinationAccountNumber) {
  if (!destinationAccountNumber) return
  for (const cust of customers) {
    const targetAcc = (cust.accounts || []).find(
      (a) => a.accountNumber === String(destinationAccountNumber).trim()
    )
    if (targetAcc) {
      if (targetAcc.status !== 'Active') {
        throw new Error(
          'Destination beneficiary account is inactive and cannot receive transfers.'
        )
      }
      if (cust.status && cust.status !== 'Active') {
        throw new Error(
          'Destination beneficiary customer is inactive and cannot receive transfers.'
        )
      }
    }
  }
}

export async function requestTransferOtp({
  email,
  customerId,
  destinationAccountNumber,
  purpose = 'transfer',
}) {
  const apiBaseUrl = import.meta.env.VITE_API_URL
  const otpApiUrl =
    import.meta.env.VITE_OTP_API_URL ||
    (apiBaseUrl ? `${apiBaseUrl}/api/otp` : '')
  const fallbackRef = `OTPREF-${Date.now()}`
  const fallbackExpiresAt = Date.now() + 5 * 60 * 1000

  if (otpApiUrl) {
    try {
      const response = await axios.post(otpApiUrl, {
        email,
        customerId,
        destinationAccountNumber,
        purpose,
      })
      const deliveryMode = response.data?.deliveryMode || 'simulated-email'
      const otp =
        typeof response.data === 'string'
          ? response.data.trim()
          : String(response.data?.otp || '').trim()

      if (deliveryMode === 'simulated-email' && !otp) {
        throw new Error('OTP API did not return a valid OTP.')
      }

      return {
        otp: otp || null,
        email,
        transactionRef: response.data?.transactionRef || fallbackRef,
        expiresAt: response.data?.expiresAt || fallbackExpiresAt,
        deliveryMode,
        previewUrl: response.data?.previewUrl || null,
        isSimulated: deliveryMode === 'simulated-email',
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Unable to send OTP via service. Please try again.'
      throw new Error(message, { cause: error })
    }
  }

  assertDemoDestinationActive(loadDemoDatabase(), destinationAccountNumber)

  const generatedOtp = String(Math.floor(100000 + Math.random() * 900000))
  return {
    otp: generatedOtp,
    email,
    transactionRef: fallbackRef,
    expiresAt: fallbackExpiresAt,
    isSimulated: true,
  }
}

export async function completeFundTransfer({
  customerId,
  sourceAccountNumber,
  destinationAccountNumber,
  amount,
  remarks,
  enteredOtp,
  expectedOtp,
  expiresAt,
  transactionRef,
  token,
}) {
  const trimmedOtp = validateOtpInputs({
    enteredOtp,
    expectedOtp,
    expiresAt,
  })

  const parsedAmount = parseAmountInput(amount)
  const numericAmount = Math.round(parsedAmount * 100) / 100
  const trimmedRemarks = remarks.trim()
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.post(
        `${apiBaseUrl}/api/transfers`,
        {
          customerId,
          sourceAccountNumber,
          destinationAccountNumber,
          amount: numericAmount,
          remarks: trimmedRemarks,
          otp: trimmedOtp,
          transactionRef,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      )
      return response.data
    } catch (error) {
      handleApiError(error, 'Fund transfer failed. Please try again.')
    }
  }

  const customers = loadDemoDatabase()
  const { matchedCustomer, matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber: sourceAccountNumber,
  })

  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    throw new Error('Transfer amount must be greater than zero.')
  }

  if (matchedAccount.availableBalance < numericAmount) {
    throw new Error('Insufficient available balance for this transfer.')
  }

  const beneficiary = (matchedAccount.beneficiaries || []).find(
    (item) => item.destinationAccountNumber === destinationAccountNumber
  )

  if (!beneficiary) {
    throw new Error('Selected beneficiary was not found for this account.')
  }

  assertDemoDestinationActive(customers, destinationAccountNumber)

  const today = new Date().toISOString().slice(0, 10)
  const txId = `TXN${Math.floor(10000 + Math.random() * 90000)}`

  matchedAccount.availableBalance =
    Math.round((matchedAccount.availableBalance - numericAmount) * 100) / 100

  matchedAccount.transactions = [
    {
      id: txId,
      accountNumber: matchedAccount.accountNumber,
      amount: numericAmount,
      remarks: `To ${beneficiary.beneficiaryName} - ${trimmedRemarks}`,
      transactionDate: today,
      transactionType: 'DR',
    },
    ...(matchedAccount.transactions || []),
  ]

  let updatedBeneficiaryBalance = null

  for (const customerRecord of customers) {
    const recipientAccount = (customerRecord.accounts || []).find(
      (acc) => acc.accountNumber === destinationAccountNumber
    )
    if (recipientAccount) {
      recipientAccount.availableBalance =
        Math.round((recipientAccount.availableBalance + numericAmount) * 100) /
        100
      recipientAccount.transactions = [
        {
          id: `${txId}C`,
          accountNumber: recipientAccount.accountNumber,
          amount: numericAmount,
          remarks: `From ${matchedAccount.accountHolderName} - ${trimmedRemarks}`,
          transactionDate: today,
          transactionType: 'CR',
        },
        ...(recipientAccount.transactions || []),
      ]
      updatedBeneficiaryBalance = recipientAccount.availableBalance
      break
    }
  }

  saveDemoDatabase(customers)

  const updatedSession = {
    token: token || `mybank-session-${matchedCustomer.customerId}`,
    customer: sanitizeCustomer(matchedCustomer),
  }
  saveSession(updatedSession)

  return {
    transactionId: txId,
    transactionDate: today,
    sourceAccountNumber: matchedAccount.accountNumber,
    sourceAccountType: matchedAccount.accountType,
    beneficiary,
    amount: numericAmount,
    currency: matchedAccount.currency || 'INR',
    remarks: trimmedRemarks,
    updatedSourceBalance: matchedAccount.availableBalance,
    updatedBeneficiaryBalance,
    updatedCustomer: updatedSession.customer,
  }
}

export function saveSession(session) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.customer?.customerId) return null
    return parsed
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY)
}
