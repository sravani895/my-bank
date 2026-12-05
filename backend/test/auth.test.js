const { after, before, beforeEach, describe, it, mock } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const bcrypt = require('bcryptjs')

const { createApp } = require('../src/app')
const { Customer } = require('../src/models/Customer')
const { Account } = require('../src/models/Account')
const { Beneficiary } = require('../src/models/Beneficiary')
const { AuditLog } = require('../src/models/AuditLog')

function buildMockCustomer(overrides = {}) {
  const base = {
    customerId: 'CUST1001',
    passwordHash: bcrypt.hashSync('Password@123', 4),
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'Active',
    ...overrides,
  }

  return {
    ...base,
    toSafeObject() {
      return {
        customerId: this.customerId,
        fullName: this.fullName,
        email: this.email,
        status: this.status,
      }
    },
  }
}

function buildMockAccount(overrides = {}) {
  const doc = {
    customerId: 'CUST1001',
    accountNumber: '4092 8810 3471',
    accountHolderName: 'Aarav Sharma',
    accountType: 'Savings',
    availableBalance: 248750.5,
    currency: 'INR',
    accountCreationDate: '2021-06-15',
    branch: 'Mumbai Main Branch',
    ifscCode: 'MYBK0001042',
    status: 'Active',
    ...overrides,
  }
  doc.toPlainObject = function toPlainObject() {
    const copy = { ...this }
    delete copy.toPlainObject
    return copy
  }
  return doc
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
    baseUrl = `http://127.0.0.1:${server.address().port}`
  })

  after(async () => {
    mock.restoreAll()
    await new Promise((resolve) => server.close(resolve))
  })

  beforeEach(() => {
    mock.restoreAll()
    mock.method(Beneficiary, 'find', async () => [])
    mock.method(AuditLog, 'create', async () => ({}))
  })

  function mockCustomerAndAccounts(customerDoc, accountDocs) {
    mock.method(Customer, 'findOne', () => {
      const queryResult = Promise.resolve(customerDoc)
      queryResult.select = () => Promise.resolve(customerDoc)
      return queryResult
    })
    mock.method(Account, 'find', async () => accountDocs)
    mock.method(Account, 'findOne', async ({ accountNumber }) =>
      accountDocs.find((acc) => acc.accountNumber === accountNumber) || null
    )
  }

  it('allows login and returns JWT when credentials are valid and account is Active', async () => {
    mockCustomerAndAccounts(buildMockCustomer(), [buildMockAccount()])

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
    assert.equal(body.customer.accounts.length, 1)
  })

  it('blocks login with 403 when customerId and password match but customer status is Inactive', async () => {
    mockCustomerAndAccounts(
      buildMockCustomer({
        customerId: 'CUST1003',
        passwordHash: bcrypt.hashSync('Inactive@2026', 4),
        status: 'Inactive',
      }),
      [buildMockAccount({ customerId: 'CUST1003', status: 'Inactive' })]
    )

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
    mockCustomerAndAccounts(buildMockCustomer({ status: 'Active' }), [
      buildMockAccount({ status: 'Inactive' }),
    ])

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
    mockCustomerAndAccounts(
      buildMockCustomer({
        customerId: 'CUST1003',
        passwordHash: bcrypt.hashSync('Inactive@2026', 4),
        status: 'Inactive',
      }),
      [buildMockAccount({ customerId: 'CUST1003', status: 'Inactive' })]
    )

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
    mockCustomerAndAccounts(buildMockCustomer(), [buildMockAccount()])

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
    mock.method(Beneficiary, 'find', async () => [])
    mock.method(AuditLog, 'create', async () => ({}))
    mockCustomerAndAccounts(buildMockCustomer({ status: 'Inactive' }), [
      buildMockAccount(),
    ])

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
    mockCustomerAndAccounts(buildMockCustomer(), [
      buildMockAccount({ accountNumber: '4092 8810 3471', status: 'Active' }),
      buildMockAccount({
        accountNumber: '4092 9904 1185',
        accountType: 'Current',
        status: 'Inactive',
      }),
    ])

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

  it('verifies a valid existing customerId before showing password step', async () => {
    mockCustomerAndAccounts(buildMockCustomer(), [buildMockAccount()])

    const response = await fetch(`${baseUrl}/api/auth/verify-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'cust1001' }),
    })

    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.verified, true)
    assert.equal(body.customerId, 'CUST1001')
  })

  it('rejects verify-customer with 400 when customerId format is invalid', async () => {
    const response = await fetch(`${baseUrl}/api/auth/verify-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'ab' }),
    })

    const body = await response.json()
    assert.equal(response.status, 400)
    assert.match(body.message, /4-20 alphanumeric/i)
  })

  it('rejects verify-customer with 404 when customerId does not exist', async () => {
    mockCustomerAndAccounts(null, [])

    const response = await fetch(`${baseUrl}/api/auth/verify-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'UNKNOWN1' }),
    })

    const body = await response.json()
    assert.equal(response.status, 404)
    assert.match(body.message, /Invalid Customer ID/i)
  })

  it('rejects verify-customer with 403 when customer status is Inactive (CUST1003)', async () => {
    mockCustomerAndAccounts(
      buildMockCustomer({
        customerId: 'CUST1003',
        status: 'Inactive',
      }),
      [buildMockAccount({ customerId: 'CUST1003', status: 'Inactive' })]
    )

    const response = await fetch(`${baseUrl}/api/auth/verify-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'cust1003' }),
    })

    const body = await response.json()
    assert.equal(response.status, 403)
    assert.equal(body.code, 'ACCOUNT_INACTIVE')
    assert.equal(body.verified, undefined)
    assert.match(body.message, /inactive/i)
  })

  it('rejects verify-customer with 403 when customer is Active but all bank accounts are Inactive', async () => {
    mockCustomerAndAccounts(buildMockCustomer({ status: 'Active' }), [
      buildMockAccount({ status: 'Inactive' }),
    ])

    const response = await fetch(`${baseUrl}/api/auth/verify-customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId: 'cust1001' }),
    })

    const body = await response.json()
    assert.equal(response.status, 403)
    assert.equal(body.code, 'ACCOUNT_INACTIVE')
    assert.equal(body.verified, undefined)
    assert.match(body.message, /inactive/i)
  })
})
