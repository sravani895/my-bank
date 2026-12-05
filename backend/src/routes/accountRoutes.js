const express = require('express')
const {
  getAccountSummary,
  getAccountDetails,
  getBeneficiaries,
  getAccountTransactions,
  addBeneficiary,
} = require('../controllers/accountController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.get('/summary', getAccountSummary)
router.get('/:accountNumber/transactions', getAccountTransactions)
router.get('/:accountNumber/beneficiaries', getBeneficiaries)
router.post('/:accountNumber/beneficiaries', addBeneficiary)
router.get('/:accountNumber', getAccountDetails)

module.exports = router
