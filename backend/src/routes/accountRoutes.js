const express = require('express')
const {
  getAccountSummary,
  getAccountDetails,
  getBeneficiaries,
} = require('../controllers/accountController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.get('/summary', getAccountSummary)
router.get('/:accountNumber/beneficiaries', getBeneficiaries)
router.get('/:accountNumber', getAccountDetails)

module.exports = router
