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
const { UpcomingTransaction } = require('../src/models/UpcomingTransaction')
const { AuditLog } = require('../src/models/AuditLog')
const nodemailer = require('nodemailer')

function createStore() {
  const customers = [
    {
      customerId: 'CUST1001',
      passwordHash: bcrypt.hashSync('Password@123', 4),
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      status: 'Active',
      persona: 'Salaried',
      consentAccepted: true,
      consentAcceptedAt: new Date(),
      toSafeObject() {
        return {
          customerId: this.customerId,
          fullName: this.fullName,
          email: this.email,
          status: this.status,
          persona: this.persona,
          consentAccepted: this.consentAccepted,
          consentAcceptedAt: this.consentAcceptedAt,
        }
      },
    },
    {
      customerId: 'CUST1002',
      passwordHash: bcrypt.hashSync('MyBank@2026', 4),
      fullName: 'Priya Nair',
      email: 'priya.nair@example.com',
      status: 'Active',
      persona: 'Business',
      consentAccepted: true,
      consentAcceptedAt: new Date(),
      toSafeObject() {
        return {
          customerId: this.customerId,
          fullName: this.fullName,
          email: this.email,
          status: this.status,
          persona: this.persona,
          consentAccepted: this.consentAccepted,
          consentAcceptedAt: this.consentAcceptedAt,
        }
      },
    },
  ]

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
    {
      customerId: 'CUST1002',
      accountNumber: '5184 2209 7612',
      accountHolderName: 'Priya Nair',
      accountType: 'Current',
      availableBalance: 86420.0,
      currency: 'INR',
      accountCreationDate: '2022-09-22',
      branch: 'Bengaluru Indiranagar',
      ifscCode: 'MYBK0002088',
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
      customerId: 'CUST1003',
      accountNumber: '6201 4489 1023',
      accountHolderName: 'Rohan Kulkarni',
      accountType: 'Savings',
      availableBalance: 32500.0,
      currency: 'INR',
      accountCreationDate: '2019-07-04',
      branch: 'Pune FC Road',
      ifscCode: 'MYBK0003011',
      status: 'Inactive',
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
      async save() {
        return this
      },
    },
    {
      id: 'BEN101',
      customerId: 'CUST1001',
      accountNumber: '4092 8810 3471',
      destinationAccountNumber: '4092 9904 1185',
      beneficiaryName: 'Aarav Current',
      bankName: 'MyBank',
      async save() {
        return this
      },
    },
  ]

  const upcoming = [
    {
      id: 'UP1001',
      customerId: 'CUST1001',
      accountNumber: '4092 8810 3471',
      title: 'Mutual Fund Monthly SIP',
      category: 'Investment',
      amount: 15000,
      dueDate: '2026-12-10',
      transactionType: 'DR',
    },
  ]

  const auditLogs = []

  return {
    customers,
    accounts,
    transactions,
    beneficiaries,
    upcoming,
    auditLogs,
  }
}

describe('MyBank Normalized Collections & All Key Features', () => {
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
    mock.method(Customer, 'findOne', (query) => {
      const matched =
        store.customers.find(
          (c) =>
            (!query.customerId || c.customerId === query.customerId) &&
            (!query.email || c.email === query.email)
        ) || null
      const result = Promise.resolve(matched)
      result.select = () => Promise.resolve(matched)
      return result
    })
    mock.method(Customer, 'create', async (payload) => {
      const doc = {
        ...payload,
        toSafeObject() {
          return {
            customerId: this.customerId,
            fullName: this.fullName,
            email: this.email,
            status: this.status,
            persona: this.persona,
            consentAccepted: this.consentAccepted,
            consentAcceptedAt: this.consentAcceptedAt,
          }
        },
      }
      store.customers.push(doc)
      return doc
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
    mock.method(Account, 'create', async (payload) => {
      const doc = {
        ...payload,
        async save() {
          return this
        },
        toPlainObject() {
          return { ...payload }
        },
      }
      store.accounts.push(doc)
      return doc
    })

    mock.method(Transaction, 'find', (query = {}) => {
      const filtered = store.transactions.filter((tx) => {
        if (query.customerId && tx.customerId !== query.customerId) return false
        if (query.accountNumber && tx.accountNumber !== query.accountNumber)
          return false
        if (query.transactionDate) {
          if (
            query.transactionDate.$gte &&
            tx.transactionDate < query.transactionDate.$gte
          )
            return false
          if (
            query.transactionDate.$lte &&
            tx.transactionDate > query.transactionDate.$lte
          )
            return false
        }
        return true
      })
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

    mock.method(Beneficiary, 'find', async (query = {}) =>
      store.beneficiaries.filter(
        (b) =>
          (!query.customerId || b.customerId === query.customerId) &&
          (!query.accountNumber || b.accountNumber === query.accountNumber)
      )
    )
    mock.method(Beneficiary, 'findOne', async (query = {}) =>
      store.beneficiaries.find(
        (b) =>
          (!query.accountNumber || b.accountNumber === query.accountNumber) &&
          (!query.id || b.id === query.id) &&
          (!query.destinationAccountNumber ||
            b.destinationAccountNumber === query.destinationAccountNumber)
      ) || null
    )
    mock.method(Beneficiary, 'create', async (payload) => {
      const doc = {
        ...payload,
        async save() {
          return this
        },
      }
      store.beneficiaries.push(doc)
      return doc
    })
    mock.method(Beneficiary, 'findOneAndDelete', async (query = {}) => {
      const idx = store.beneficiaries.findIndex(
        (b) => b.accountNumber === query.accountNumber && b.id === query.id
      )
      if (idx === -1) return null
      const [removed] = store.beneficiaries.splice(idx, 1)
      return removed
    })

    mock.method(UpcomingTransaction, 'find', ({ customerId }) => {
      const filtered = store.upcoming.filter(
        (item) => item.customerId === customerId
      )
      return {
        sort: () => ({
          limit: async (limit) => filtered.slice(0, limit),
        }),
      }
    })

    mock.method(AuditLog, 'create', async (payload) => {
      const entry = { ...payload, createdAt: new Date().toISOString() }
      store.auditLogs.unshift(entry)
      return entry
    })
    mock.method(AuditLog, 'find', ({ customerId }) => {
      const filtered = store.auditLogs.filter(
        (item) => item.customerId === customerId
      )
      return {
        sort: () => ({
          limit: () => ({
            lean: async () => filtered,
          }),
        }),
      }
    })
  }

  async function loginAs(store, customerId = 'CUST1001') {
    wireStoreMocks(store)
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId,
        password: 'Password@123',
      }),
    })
    const body = await res.json()
    assert.equal(res.status, 200)
    return body.token
  }

  it('registers a new customer only when data consent checkbox is accepted', async () => {
    const store = createStore()
    wireStoreMocks(store)

    const missingConsentRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1009',
        fullName: 'Meera Iyer',
        email: 'meera@example.com',
        password: 'Password@123',
        accountType: 'Savings',
        persona: 'Student',
        consentAccepted: false,
      }),
    })
    assert.equal(missingConsentRes.status, 400)

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST1009',
        fullName: 'Meera Iyer',
        email: 'meera@example.com',
        password: 'Password@123',
        accountType: 'Savings',
        persona: 'Student',
        consentAccepted: true,
      }),
    })
    const regBody = await regRes.json()
    assert.equal(regRes.status, 201)
    assert.ok(regBody.token)
    assert.equal(regBody.customer.persona, 'Student')
    assert.equal(regBody.customer.consentAccepted, true)
    assert.equal(regBody.customer.accounts.length, 1)
    assert.ok(store.auditLogs.some((l) => l.action === 'REGISTER_CUSTOMER'))
  })

  it('returns personalized dashboard data, upcoming transactions, and audit logs', async () => {
    const store = createStore()
    const token = await loginAs(store)

    const summaryRes = await fetch(
      `${baseUrl}/api/accounts/summary?customerId=CUST1001`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const summaryBody = await summaryRes.json()
    assert.equal(summaryRes.status, 200)
    assert.equal(summaryBody.persona, 'Salaried')
    assert.equal(summaryBody.upcomingTransactions.length, 1)
    assert.ok(summaryBody.personalizedProducts.length > 0)
    assert.equal(summaryBody.recentTransactions.length, 10)

    const auditRes = await fetch(`${baseUrl}/api/audit-logs`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const auditBody = await auditRes.json()
    assert.equal(auditRes.status, 200)
    assert.ok(auditBody.logs.some((l) => l.action === 'VIEW_ACCOUNT_SUMMARY'))
  })

  it('supports date-range transaction filtering across dashboard and account details', async () => {
    const store = createStore()
    const token = await loginAs(store)
    const encodedAccount = encodeURIComponent('4092 8810 3471')

    const rangeRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/transactions?from=2026-11-05&to=2026-11-08`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const rangeBody = await rangeRes.json()
    assert.equal(rangeRes.status, 200)
    assert.equal(rangeBody.transactions.length, 4)

    const customerTxRes = await fetch(
      `${baseUrl}/api/accounts/transactions?from=2026-11-10&to=2026-11-12`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const customerTxBody = await customerTxRes.json()
    assert.equal(customerTxRes.status, 200)
    assert.equal(customerTxBody.transactions.length, 3)
  })

  it('requires OTP for add beneficiary and supports edit and delete beneficiary operations', async () => {
    const store = createStore()
    const token = await loginAs(store)
    const encodedAccount = encodeURIComponent('4092 8810 3471')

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

    const missingIfscRes = await fetch(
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
    assert.equal(missingIfscRes.status, 400)

    const missingOtpRes = await fetch(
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
          ifscCode: 'HDFC0001234',
        }),
      }
    )
    assert.equal(missingOtpRes.status, 400)

    const otpRes = await fetch(`${baseUrl}/api/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav.sharma@example.com',
        customerId: 'CUST1001',
        destinationAccountNumber: '7745 1902 8834',
        purpose: 'add-beneficiary',
      }),
    })
    const otpBody = await otpRes.json()
    assert.equal(otpRes.status, 200)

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
          ifscCode: 'hdfc0001234',
          otp: otpBody.otp,
          transactionRef: otpBody.transactionRef,
        }),
      }
    )
    const addBody = await addRes.json()
    assert.equal(addRes.status, 201)
    assert.equal(addBody.beneficiary.ifscCode, 'HDFC0001234')
    assert.equal(storedChallenge.used, true)
    const createdId = addBody.beneficiary.id

    const missingPasswordEditRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries/${createdId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Meera Iyer Updated',
          destinationAccountNumber: '7745 1902 8834',
          bankName: 'Yes Bank',
          ifscCode: 'YESB0000456',
        }),
      }
    )
    assert.equal(missingPasswordEditRes.status, 400)

    const wrongPasswordEditRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries/${createdId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Meera Iyer Updated',
          destinationAccountNumber: '7745 1902 8834',
          bankName: 'Yes Bank',
          ifscCode: 'YESB0000456',
          password: 'WrongPassword@1',
        }),
      }
    )
    const wrongPasswordEditBody = await wrongPasswordEditRes.json()
    assert.equal(wrongPasswordEditRes.status, 403)
    assert.equal(wrongPasswordEditBody.code, 'INVALID_PROFILE_PASSWORD')

    const editRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries/${createdId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Meera Iyer Updated',
          destinationAccountNumber: '7745 1902 8834',
          bankName: 'Yes Bank',
          ifscCode: 'YESB0000456',
          password: 'Password@123',
        }),
      }
    )
    const editBody = await editRes.json()
    assert.equal(editRes.status, 200)
    assert.equal(editBody.beneficiary.beneficiaryName, 'Meera Iyer Updated')
    assert.equal(editBody.beneficiary.bankName, 'Yes Bank')
    assert.equal(editBody.beneficiary.ifscCode, 'YESB0000456')

    const deleteRes = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries/${createdId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    )
    const deleteBody = await deleteRes.json()
    assert.equal(deleteRes.status, 200)
    assert.equal(deleteBody.beneficiaries.length, 2)
  })

  it('rejects adding an inactive MyBank account as a beneficiary', async () => {
    const store = createStore()
    const token = await loginAs(store)
    const encodedAccount = encodeURIComponent('4092 8810 3471')

    const res = await fetch(
      `${baseUrl}/api/accounts/${encodedAccount}/beneficiaries`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          beneficiaryName: 'Rohan Kulkarni',
          destinationAccountNumber: '6201 4489 1023',
          bankName: 'MyBank',
        }),
      }
    )
    const body = await res.json()
    assert.equal(res.status, 403)
    assert.equal(body.code, 'BENEFICIARY_ACCOUNT_INACTIVE')
    assert.match(body.message, /inactive/i)
    assert.ok(
      store.auditLogs.some(
        (l) => l.action === 'ADD_BENEFICIARY' && l.status === 'DENIED'
      )
    )
  })

  it('enforces single-use OTP and records transfer & audit logs', async () => {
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

    const otpRes = await fetch(`${baseUrl}/api/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav.sharma@example.com',
        customerId: 'CUST1001',
      }),
    })
    const otpBody = await otpRes.json()
    assert.equal(otpRes.status, 200)
    assert.equal(otpBody.deliveryMode, 'simulated-email')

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
    assert.equal(storedChallenge.used, true)
    assert.equal(recordedTransfers.length, 1)
    assert.ok(store.auditLogs.some((l) => l.action === 'FUND_TRANSFER'))
  })

  it('stops OTP and fund transfer when beneficiary customer CUST1002 later becomes Inactive', async () => {
    const store = createStore()
    const token = await loginAs(store)

    // CUST1002 was Active when added as beneficiary, then later marked Inactive
    store.customers[1].status = 'Inactive'

    const otpRes = await fetch(`${baseUrl}/api/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav.sharma@example.com',
        customerId: 'CUST1001',
        destinationAccountNumber: '5184 2209 7612',
      }),
    })
    const otpBody = await otpRes.json()
    assert.equal(otpRes.status, 403)
    assert.equal(otpBody.code, 'BENEFICIARY_ACCOUNT_INACTIVE')

    const transferRes = await fetch(`${baseUrl}/api/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        customerId: 'CUST1001',
        sourceAccountNumber: '4092 8810 3471',
        destinationAccountNumber: '5184 2209 7612',
        amount: 1000,
        remarks: 'Should fail for inactive CUST1002',
        otp: '123456',
      }),
    })
    const transferBody = await transferRes.json()
    assert.equal(transferRes.status, 403)
    assert.equal(transferBody.code, 'BENEFICIARY_ACCOUNT_INACTIVE')
    assert.equal(store.accounts[0].availableBalance, 248750.5)
    assert.equal(store.accounts[2].availableBalance, 86420.0)
  })

  it('sends OTP via SMTP without exposing OTP in JSON response and verifies on transfer', async () => {
    const store = createStore()
    const token = await loginAs(store)

    let sentMailPayload = null
    let storedChallenge = null

    process.env.SMTP_HOST = 'smtp.example.test'
    process.env.SMTP_USER = 'sender@example.test'
    process.env.SMTP_PASS = 'app-password'

    mock.method(nodemailer, 'createTransport', () => ({
      async sendMail(mail) {
        sentMailPayload = mail
        return { messageId: 'msg-123' }
      },
    }))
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
    mock.method(Transfer, 'create', async (payload) => payload)

    try {
      const otpRes = await fetch(`${baseUrl}/api/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'aarav.sharma@example.com',
          customerId: 'CUST1001',
          destinationAccountNumber: '5184 2209 7612',
        }),
      })
      const otpBody = await otpRes.json()
      assert.equal(otpRes.status, 200)
      assert.equal(otpBody.deliveryMode, 'email')
      assert.equal(otpBody.otp, undefined)
      assert.ok(sentMailPayload)
      assert.equal(sentMailPayload.to, 'aarav.sharma@example.com')
      assert.match(sentMailPayload.text, new RegExp(storedChallenge.otp))

      const transferRes = await fetch(`${baseUrl}/api/transfers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerId: 'CUST1001',
          sourceAccountNumber: '4092 8810 3471',
          destinationAccountNumber: '5184 2209 7612',
          amount: '1,000',
          remarks: 'Email OTP verified transfer',
          otp: storedChallenge.otp,
          transactionRef: otpBody.transactionRef,
        }),
      })
      assert.equal(transferRes.status, 200)
      assert.equal(storedChallenge.used, true)
    } finally {
      delete process.env.SMTP_HOST
      delete process.env.SMTP_USER
      delete process.env.SMTP_PASS
    }
  })
})
