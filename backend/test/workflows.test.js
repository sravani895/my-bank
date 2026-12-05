const { after, before, beforeEach, describe, it, mock } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const bcrypt = require('bcryptjs')

const { createApp } = require('../src/app')
const { Customer } = require('../src/models/Customer')
const { Account } = require('../src/models/Account')
const { Transaction } = require('../src/models/Transaction')
const { Beneficiary } = require('../src/models/Beneficiary')
const { OtpChallenge } = require('../src/models/OtpChallenge')
const { Transfer } = require('../src/models/Transfer')

function createStore() {
  const customer = {
    customerId: 'CUST1001',
    passwordHash: bcrypt.hashSync('Password@123', 4),
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'Active',
    toSafeObject() {
      return {
        customerId: this.customerId,
        fullName: this.fullName,
        email: this.email,
        status: this.status,
      }
    },
  }

  const accounts = [
    {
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
      async save() {
        return this
      },
      toPlainObject() {
        return {
          customerId: this.customerId,
          accountNumber: this.accountNumber,
          accountHolderName: this.accountHolderName,
          accountType: this.accountType,
          availableBalance: this.availableBalance,
          currency: this.currency,
          accountCreationDate: this.accountCreationDate,
          branch: this.branch,
          ifscCode: this.ifscCode,
          status: this.status,
        }
      },
    },
    {
      customerId: 'CUST1001',
      accountNumber: '4092 9904 1185',
      accountHolderName: 'Aarav Sharma',
      accountType: 'Current',
      availableBalance: 512400.0,
      currency: 'INR',
      accountCreationDate: '2023-03-10',
      branch: 'Mumbai Main Branch',
      ifscCode: 'MYBK0001042',
      status: 'Active',
      async save() {
        return this
      },
      toPlainObject() {
        return {
          customerId: this.customerId,
          accountNumber: this.accountNumber,
          accountHolderName: this.accountHolderName,
          accountType: this.accountType,
          availableBalance: this.availableBalance,
          currency: this.currency,
          accountCreationDate: this.accountCreationDate,
          branch: this.branch,
          ifscCode: this.ifscCode,
          status: this.status,
        }
      },
    },
  ]

  const transactions = Array.from({ length: 12 }, (_, idx) => ({
    id: `TXN${9001 + idx}`,
    customerId: 'CUST1001',
    accountNumber: '4092 8810 3471',
    amount: 1000 + idx * 100,
    remarks: `Transaction #${idx + 1}`,
    transactionDate: `2026-11-${String(idx + 1).padStart(2, '0')}`,
    transactionType: idx % 2 === 0 ? 'CR' : 'DR',
  }))

  const beneficiaries = [
    {
      id: 'BEN100',
      customerId: 'CUST1001',
      accountNumber: '4092 8810 3471',
      destinationAccountNumber: '5184 2209 7612',
      beneficiaryName: 'Priya Nair',
      bankName: 'MyBank',
    },
    {
      id: 'BEN101',
      customerId: 'CUST1001',
      accountNumber: '4092 8810 3471',
      destinationAccountNumber: '4092 9904 1185',
      beneficiaryName: 'Aarav Current',
      bankName: 'MyBank',
    },
  ]

  return { customer, accounts, transactions, beneficiaries }
}

describe('MyBank Normalized Collections & Workflows API', () => {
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
  })

  function wireStoreMocks(store) {
    mock.method(Customer, 'findOne', ({ customerId }) => {
      const matched =
        store.customer.customerId === customerId ? store.customer : null
      const result = Promise.resolve(matched)
      result.select = () => Promise.resolve(matched)
      return result
    })

    mock.method(Account, 'find', async ({ customerId }) =>
      store.accounts.filter((acc) => acc.customerId === customerId)
    )
    mock.method(Account, 'findOne', async (query) =>
      store.accounts.find(
        (acc) =>
          (!query.customerId || acc.customerId === query.customerId) &&
          (!query.accountNumber || acc.accountNumber === query.accountNumber)
      ) || null
    )

    mock.method(Transaction, 'find', ({ accountNumber }) => {
      const filtered = store.transactions.filter(
        (tx) => tx.accountNumber === accountNumber
      )
      return {
        sort: () => ({
          limit: async (limit) =>
            [...filtered]
              .sort(
                (a, b) =>
                  new Date(b.transactionDate) - new Date(a.transactionDate)
              )
              .slice(0, limit),
        }),
      }
    })
    mock.method(Transaction, 'create', async (payload) => {
      store.transactions.unshift(payload)
      return payload
    })

    mock.method(Beneficiary, 'find', async (query) =>
      store.beneficiaries.filter(
        (b) =>
          (!query.customerId || b.customerId === query.customerId) &&
          (!query.accountNumber || b.accountNumber === query.accountNumber)
      )
    )
    mock.method(Beneficiary, 'findOne', async (query) =>
      store.beneficiaries.find(
        (b) =>
          b.accountNumber === query.accountNumber &&
          b.destinationAccountNumber === query.destinationAccountNumber
      ) || null
    )
    mock.method(Beneficiary, 'create', async (payload) => {
      store.beneficiaries.push(payload)
      return payload
    })
  }

  async function loginAs(store) {
    wireStoreMocks(store)
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: store.customer.customerId,
        password: 'Password@123',
      }),
    })
    const body = await res.json()
    assert.equal(res.status, 200)
    return body.token
  }

  it('retrieves /api/auth/me and /api/accounts/summary from separate collections', async () => {
    const store = createStore()
    const token = await loginAs(store)

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const meBody = await meRes.json()
    assert.equal(meRes.status, 200)
    assert.equal(meBody.customer.customerId, 'CUST1001')
    assert.equal(meBody.customer.accounts.length, 2)

    const summaryRes = await fetch(
      `${baseUrl}/api/accounts/summary?customerId=CUST1001`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const summaryBody = await summaryRes.json()
    assert.equal(summaryRes.status, 200)
    assert.equal(summaryBody.accounts[0].beneficiaries.length, 2)
  })

  it('returns account details with last 10 transactions sorted descending', async () => {
    const store = createStore()
    const token = await loginAs(store)
    const encodedAccount = encodeURIComponent('4092 8810 3471')

    const detailsRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}?customerId=CUST1001`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const details = await detailsRes.json()
    assert.equal(detailsRes.status, 200)
    assert.equal(details.transactions.length, 10)
    assert.equal(details.transactions[0].transactionDate, '2026-11-12')

    const txRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/transactions?limit=5`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const txBody = await txRes.json()
    assert.equal(txRes.status, 200)
    assert.equal(txBody.transactions.length, 5)
  })

  it('lists and adds beneficiaries in the beneficiaries collection while rejecting duplicates', async () => {
    const store = createStore()
    const token = await loginAs(store)
    const encodedAccount = encodeURIComponent('4092 8810 3471')

    const listRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries?customerId=CUST1001`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const listBody = await listRes.json()
    assert.equal(listRes.status, 200)
    assert.equal(listBody.beneficiaries.length, 2)

    const addRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Meera Iyer',
          destinationAccountNumber: '7745 1902 8834',
          bankName: 'HDFC Bank',
        }),
      }
    )
    const addBody = await addRes.json()
    assert.equal(addRes.status, 201)
    assert.equal(addBody.beneficiaries.length, 3)

    const dupRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Meera Iyer',
          destinationAccountNumber: '7745 1902 8834',
          bankName: 'HDFC Bank',
        }),
      }
    )
    assert.equal(dupRes.status, 409)
  })

  it('creates, verifies, and consumes OTP and updates accounts, transactions, and transfers', async () => {
    const store = createStore()
    const token = await loginAs(store)

    let storedChallenge = null
    mock.method(OtpChallenge, 'create', async (payload) => {
      storedChallenge = {
        ...payload,
        async save() {
          return this
        },
      }
      return storedChallenge
    })
    mock.method(OtpChallenge, 'findOne', async ({ transactionRef, email }) => {
      if (
        storedChallenge &&
        storedChallenge.transactionRef === transactionRef &&
        storedChallenge.email === email
      ) {
        return storedChallenge
      }
      return null
    })

    const recordedTransfers = []
    mock.method(Transfer, 'create', async (payload) => {
      recordedTransfers.push(payload)
      return payload
    })
    mock.method(Transfer, 'find', () => ({
      sort: () => ({
        limit: () => ({
          lean: async () => recordedTransfers,
        }),
      }),
    }))

    const otpRes = await fetch(`${baseUrl}/api/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav.sharma@example.com' }),
    })
    const otpBody = await otpRes.json()
    assert.equal(otpRes.status, 200)
    assert.match(otpBody.otp, /^\d{6}$/)

    const transferRes = await fetch(`${baseUrl}/api/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        customerId: 'CUST1001',
        sourceAccountNumber: '4092 8810 3471',
        destinationAccountNumber: '4092 9904 1185',
        amount: 5000,
        remarks: 'Internal savings to current',
        otp: otpBody.otp,
        transactionRef: otpBody.transactionRef,
      }),
    })
    const receipt = await transferRes.json()
    assert.equal(transferRes.status, 200)
    assert.equal(receipt.updatedSourceBalance, 243750.5)
    assert.equal(receipt.updatedBeneficiaryBalance, 517400)
    assert.equal(
      receipt.updatedCustomer.accounts[1].availableBalance,
      517400
    )
    assert.equal(store.transactions.length, 14)
    assert.equal(recordedTransfers.length, 1)

    const historyRes = await fetch(`${baseUrl}/api/transfers`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const historyBody = await historyRes.json()
    assert.equal(historyRes.status, 200)
    assert.equal(historyBody.transfers.length, 1)
  })
})
