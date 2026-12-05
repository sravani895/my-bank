const { after, before, beforeEach, describe, it, mock } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const bcrypt = require('bcryptjs')

const { createApp } = require('../src/app')
const { Customer } = require('../src/models/Customer')

function buildMockCustomerDoc(overrides = {}) {
  const base = {
    customerId: 'CUST1001',
    passwordHash: bcrypt.hashSync('Password@123', 4),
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
        transactions: [],
        beneficiaries: [
          {
            id: 'BEN100',
            destinationAccountNumber: '5184 2209 7612',
            beneficiaryName: 'Priya Nair',
            bankName: 'MyBank',
          },
        ],
      },
    ],
    ...overrides,
  }

  return {
    ...base,
    toSafeObject() {
      const copy = { ...this }
      delete copy.passwordHash
      delete copy.toSafeObject
      return copy
    },
  }
}

describe('MyBank Auth & Inactive Account Login Flow', () => {
  let server
  let baseUrl

  before(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret'
    process.env.JWT_EXPIRES_IN = '1h'
    const app = createApp()
    server = http.createServer(app)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
  })

  after(async () => {
    mock.restoreAll()
    await new Promise((resolve) => server.close(resolve))
  })

  beforeEach(() => {
    mock.restoreAll()
  })

  function mockCustomerLookup(customerDoc) {
    mock.method(Customer, 'findOne', () => {
      const queryResult = Promise.resolve(customerDoc)
      queryResult.select = () => Promise.resolve(customerDoc)
      return queryResult
    })
  }

  it('allows login and returns JWT when credentials are valid and account is Active', async () => {
    const activeCustomer = buildMockCustomerDoc()
    mockCustomerLookup(activeCustomer)

    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'cust1001',
        password: 'Password@123',
      }),
    })

    const body = await response.json()
    assert.equal(response.status, 200)
    assert.ok(body.token)
    assert.equal(body.customer.customerId, 'CUST1001')
    assert.equal(body.customer.passwordHash, undefined)
  })

  it('blocks login with 403 when customerId and password match but customer status is Inactive', async () => {
    const inactiveCustomer = buildMockCustomerDoc({
      customerId: 'CUST1003',
      passwordHash: bcrypt.hashSync('Inactive@2026', 4),
      status: 'Inactive',
    })
    mockCustomerLookup(inactiveCustomer)

    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1003',
        password: 'Inactive@2026',
      }),
    })

    const body = await response.json()
    assert.equal(response.status, 403)
    assert.equal(body.code, 'ACCOUNT_INACTIVE')
    assert.equal(body.token, undefined)
    assert.match(body.message, /inactive/i)
  })

  it('blocks login with 403 when customer status is Active but all bank accounts are Inactive', async () => {
    const customerWithOnlyInactiveAccounts = buildMockCustomerDoc({
      status: 'Active',
      accounts: [
        {
          accountNumber: '4092 8810 3471',
          accountHolderName: 'Aarav Sharma',
          accountType: 'Savings',
          availableBalance: 1000,
          currency: 'INR',
          accountCreationDate: '2021-06-15',
          branch: 'Mumbai Main Branch',
          ifscCode: 'MYBK0001042',
          status: 'Inactive',
          transactions: [],
          beneficiaries: [],
        },
      ],
    })
    mockCustomerLookup(customerWithOnlyInactiveAccounts)

    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1001',
        password: 'Password@123',
      }),
    })

    const body = await response.json()
    assert.equal(response.status, 403)
    assert.equal(body.code, 'ACCOUNT_INACTIVE')
    assert.equal(body.token, undefined)
  })

  it('returns 401 instead of revealing inactive status when password is wrong', async () => {
    const inactiveCustomer = buildMockCustomerDoc({
      customerId: 'CUST1003',
      passwordHash: bcrypt.hashSync('Inactive@2026', 4),
      status: 'Inactive',
    })
    mockCustomerLookup(inactiveCustomer)

    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1003',
        password: 'WrongPassword123',
      }),
    })

    const body = await response.json()
    assert.equal(response.status, 401)
    assert.equal(body.code, undefined)
    assert.equal(body.token, undefined)
    assert.match(body.message, /Invalid Customer ID or Password/i)
  })

  it('rejects protected API calls with 403 if customer becomes Inactive after token issuance', async () => {
    const activeCustomer = buildMockCustomerDoc()
    mockCustomerLookup(activeCustomer)

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1001',
        password: 'Password@123',
      }),
    })
    const { token } = await loginRes.json()
    assert.ok(token)

    mock.restoreAll()
    mockCustomerLookup(buildMockCustomerDoc({ status: 'Inactive' }))

    const summaryRes = await fetch(
      `${baseUrl}/api/accounts/summary?customerId=CUST1001`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )

    const summaryBody = await summaryRes.json()
    assert.equal(summaryRes.status, 403)
    assert.equal(summaryBody.code, 'ACCOUNT_INACTIVE')
  })

  it('blocks fund transfers from an Inactive sub-account even when customer has another Active account', async () => {
    const mixedCustomer = buildMockCustomerDoc({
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
          transactions: [],
          beneficiaries: [],
        },
        {
          accountNumber: '4092 9904 1185',
          accountHolderName: 'Aarav Sharma',
          accountType: 'Current',
          availableBalance: 50000,
          currency: 'INR',
          accountCreationDate: '2023-03-10',
          branch: 'Mumbai Main Branch',
          ifscCode: 'MYBK0001042',
          status: 'Inactive',
          transactions: [],
          beneficiaries: [
            {
              id: 'BEN200',
              destinationAccountNumber: '5184 3310 9044',
              beneficiaryName: 'Priya Nair (Savings)',
              bankName: 'MyBank',
            },
          ],
        },
      ],
    })
    mockCustomerLookup(mixedCustomer)

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1001',
        password: 'Password@123',
      }),
    })
    assert.equal(loginRes.status, 200)
    const { token } = await loginRes.json()

    const transferRes = await fetch(`${baseUrl}/api/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        customerId: 'CUST1001',
        sourceAccountNumber: '4092 9904 1185',
        destinationAccountNumber: '5184 3310 9044',
        amount: 500,
        remarks: 'Test transfer',
        otp: '123456',
      }),
    })

    const transferBody = await transferRes.json()
    assert.equal(transferRes.status, 403)
    assert.equal(transferBody.code, 'ACCOUNT_INACTIVE')
  })
})
