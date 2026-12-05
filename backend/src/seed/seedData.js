const bcrypt = require('bcryptjs')
const { Customer } = require('../models/Customer')
const { Account } = require('../models/Account')
const { Transaction } = require('../models/Transaction')
const { Beneficiary } = require('../models/Beneficiary')
const { UpcomingTransaction } = require('../models/UpcomingTransaction')
const { connectDatabase } = require('../config/db')

const DEMO_CUSTOMERS = [
  {
    customerId: 'CUST1001',
    password: 'Password@123',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'Active',
    persona: 'Salaried',
    upcomingTransactions: [
      { id: 'UP1001', accountNumber: '4092 8810 3471', title: 'Mutual Fund Monthly SIP', category: 'Investment', amount: 15000, dueDate: '2026-12-10', transactionType: 'DR' },
      { id: 'UP1002', accountNumber: '4092 8810 3471', title: 'Electricity Bill AutoPay', category: 'Utilities', amount: 3450, dueDate: '2026-12-14', transactionType: 'DR' },
      { id: 'UP1003', accountNumber: '4092 9904 1185', title: 'Client Retainer Settlement', category: 'Receivable', amount: 64500, dueDate: '2026-12-18', transactionType: 'CR' },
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
    upcomingTransactions: [
      { id: 'UP2001', accountNumber: '5184 2209 7612', title: 'Studio Lease Auto-Debit', category: 'Rent', amount: 24000, dueDate: '2026-12-10', transactionType: 'DR' },
      { id: 'UP2002', accountNumber: '5184 2209 7612', title: 'GST Quarterly Settlement', category: 'Tax', amount: 18500, dueDate: '2026-12-20', transactionType: 'DR' },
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

async function seedCustomers() {
  // Remove legacy embedded accounts array if migrating from an earlier seed.
  await Customer.collection.updateMany(
    { accounts: { $exists: true } },
    { $unset: { accounts: '' } }
  )

  for (const record of DEMO_CUSTOMERS) {
    const existingCustomer = await Customer.findOne({
      customerId: record.customerId,
    })

    if (!existingCustomer) {
      const passwordHash = await bcrypt.hash(record.password, 10)
      await Customer.create({
        customerId: record.customerId,
        passwordHash,
        fullName: record.fullName,
        email: record.email,
        status: record.status,
        persona: record.persona || 'Standard',
        consentAccepted: true,
        consentAcceptedAt: new Date(),
      })
    } else if (!existingCustomer.persona || existingCustomer.persona === 'Standard') {
      existingCustomer.persona = record.persona || 'Standard'
      if (existingCustomer.consentAccepted === undefined) {
        existingCustomer.consentAccepted = true
        existingCustomer.consentAcceptedAt = new Date()
      }
      await existingCustomer.save()
    }

    for (const upcoming of record.upcomingTransactions || []) {
      const existingUpcoming = await UpcomingTransaction.findOne({ id: upcoming.id })
      if (!existingUpcoming) {
        await UpcomingTransaction.create({
          ...upcoming,
          customerId: record.customerId,
        })
      }
    }

    for (const acc of record.accounts || []) {
      const existingAccount = await Account.findOne({
        accountNumber: acc.accountNumber,
      })

      if (!existingAccount) {
        await Account.create({
          customerId: record.customerId,
          accountNumber: acc.accountNumber,
          accountHolderName: acc.accountHolderName,
          accountType: acc.accountType,
          availableBalance: acc.availableBalance,
          currency: acc.currency,
          accountCreationDate: acc.accountCreationDate,
          branch: acc.branch,
          ifscCode: acc.ifscCode,
          status: acc.status,
        })
      }

      for (const tx of acc.transactions || []) {
        const existingTx = await Transaction.findOne({ id: tx.id })
        if (!existingTx) {
          await Transaction.create({
            id: tx.id,
            customerId: record.customerId,
            accountNumber: acc.accountNumber,
            amount: tx.amount,
            remarks: tx.remarks,
            transactionDate: tx.transactionDate,
            transactionType: tx.transactionType,
          })
        }
      }

      for (const ben of acc.beneficiaries || []) {
        const existingBen = await Beneficiary.findOne({
          accountNumber: acc.accountNumber,
          destinationAccountNumber: ben.destinationAccountNumber,
        })
        if (!existingBen) {
          await Beneficiary.create({
            id: ben.id,
            customerId: record.customerId,
            accountNumber: acc.accountNumber,
            destinationAccountNumber: ben.destinationAccountNumber,
            beneficiaryName: ben.beneficiaryName,
            bankName: ben.bankName,
          })
        }
      }
    }
  }
}

if (require.main === module) {
  require('dotenv').config()
  const mongoose = require('mongoose')

  connectDatabase()
    .then(seedCustomers)
    .then(() => {
      console.log('MyBank demo customers seeded successfully.')
      return mongoose.disconnect()
    })
    .catch((error) => {
      console.error('Failed to seed MyBank customers:', error)
      process.exit(1)
    })
}

module.exports = { DEMO_CUSTOMERS, seedCustomers }
