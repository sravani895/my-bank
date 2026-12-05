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
    {
      id: 'PROD-SAL-3',
      name: 'Automated Mutual Fund SIP',
      category: 'Investments',
      highlight: 'Zero-commission direct plans synced with salary credit',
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
      name: 'Merchant QR & Instant Settlement',
      category: 'Payments',
      highlight: 'Zero MDR on UPI collections with T+0 settlement',
    },
    {
      id: 'PROD-BUS-3',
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
    {
      id: 'PROD-STU-2',
      name: 'Global Education Loan',
      category: 'Loans',
      highlight: 'Preferential student interest rate with flexible moratorium',
    },
  ],
  Senior: [
    {
      id: 'PROD-SEN-1',
      name: 'Senior Citizen 8.25% Term Deposit',
      category: 'Fixed Deposit',
      highlight: '+0.75% extra annual interest with monthly payout option',
    },
    {
      id: 'PROD-SEN-2',
      name: 'Priority Doorstep Banking',
      category: 'Privilege Service',
      highlight: 'Dedicated relationship desk and zero-fee cheque pickup',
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

function getPersonalizedProducts(persona = 'Standard') {
  return PERSONA_PRODUCTS[persona] || PERSONA_PRODUCTS.Standard
}

module.exports = { PERSONA_PRODUCTS, getPersonalizedProducts }
