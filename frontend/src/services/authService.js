import axios from 'axios'

const SESSION_STORAGE_KEY = 'mybank_customer_session'
const DEMO_DB_STORAGE_KEY = 'mybank_accounts_db_v1'
const CUSTOMER_ID_PATTERN = /^[A-Za-z0-9_-]{4,20}$/

const INITIAL_DEMO_CUSTOMERS = [
  {
    customerId: 'CUST1001',
    password: 'Password@123',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'Active',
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

export function validateLoginFields({ customerId, password }) {
  const errors = {}
  const trimmedCustomerId = customerId.trim()

  if (!trimmedCustomerId) {
    errors.customerId = 'Customer ID is required.'
  } else if (!CUSTOMER_ID_PATTERN.test(trimmedCustomerId)) {
    errors.customerId = 'Customer ID must be 4–20 alphanumeric characters.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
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

  const numericAmount = Number(amount)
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

function getLastTenTransactions(transactions = []) {
  return [...transactions]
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

  const isCustomerInactive =
    matchedCustomer.status && matchedCustomer.status !== 'Active'
  const hasActiveAccount = (matchedCustomer.accounts || []).some(
    (account) => account.status === 'Active'
  )

  if (isCustomerInactive || !hasActiveAccount) {
    throw new Error(
      'Your account is inactive. Login is not allowed. Please contact customer support to reactivate your account.'
    )
  }

  const session = {
    token: `mybank-session-${matchedCustomer.customerId}`,
    customer: sanitizeCustomer(matchedCustomer),
  }

  saveSession(session)
  return session
}

export async function getAccountSummary({ customerId, token }) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(`${apiBaseUrl}/api/accounts/summary`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        params: { customerId },
      })
      return response.data
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Unable to retrieve account summary. Please try again.'
      throw new Error(message, { cause: error })
    }
  }

  const customers = loadDemoDatabase()
  const matchedCustomer = findDemoCustomer(customers, customerId)
  const safeCustomer = sanitizeCustomer(matchedCustomer)

  return {
    customerId: safeCustomer.customerId,
    fullName: safeCustomer.fullName,
    email: safeCustomer.email,
    accounts: safeCustomer.accounts,
  }
}

export async function getAccountDetails({ customerId, accountNumber, token }) {
  const apiBaseUrl = import.meta.env.VITE_API_URL

  if (apiBaseUrl) {
    try {
      const response = await axios.get(
        `${apiBaseUrl}/api/accounts/${encodeURIComponent(accountNumber)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          params: { customerId },
        }
      )
      const data = response.data
      return {
        ...data,
        transactions: getLastTenTransactions(data.transactions),
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Unable to retrieve account details. Please try again.'
      throw new Error(message, { cause: error })
    }
  }

  const customers = loadDemoDatabase()
  const { matchedAccount } = findDemoAccount(customers, {
    customerId,
    accountNumber,
  })

  return {
    ...matchedAccount,
    transactions: getLastTenTransactions(matchedAccount.transactions),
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
      const message =
        error.response?.data?.message ||
        'Unable to retrieve beneficiaries. Please try again.'
      throw new Error(message, { cause: error })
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

export async function requestTransferOtp({ email }) {
  const otpApiUrl = import.meta.env.VITE_OTP_API_URL
  const transactionRef = `OTPREF-${Date.now()}`
  const expiresAt = Date.now() + 5 * 60 * 1000

  if (otpApiUrl) {
    try {
      const response = await axios.post(otpApiUrl, { email })
      const otp = String(response.data?.otp || response.data || '').trim()
      if (!otp) {
        throw new Error('Third-party OTP API did not return a valid OTP.')
      }
      return {
        otp,
        email,
        transactionRef,
        expiresAt,
        isSimulated: false,
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        'Unable to send OTP via third-party service. Please try again.'
      throw new Error(message, { cause: error })
    }
  }

  const generatedOtp = String(Math.floor(100000 + Math.random() * 900000))
  return {
    otp: generatedOtp,
    email,
    transactionRef,
    expiresAt,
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
  token,
}) {
  const trimmedOtp = String(enteredOtp || '').trim()

  if (!trimmedOtp) {
    throw new Error('Please enter the OTP sent to your email.')
  }

  if (expiresAt && Date.now() > expiresAt) {
    throw new Error('OTP has expired. Please request a new OTP.')
  }

  if (trimmedOtp !== String(expectedOtp || '').trim()) {
    throw new Error(
      'Invalid OTP. The entered OTP does not match this transaction.'
    )
  }

  const numericAmount = Math.round(Number(amount) * 100) / 100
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
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      )
      return response.data
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Fund transfer failed. Please try again.'
      throw new Error(message, { cause: error })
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
