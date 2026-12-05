const express = require('express')
const {
  getAccountSummary,
  getCustomerTransactions,
  getAccountDetails,
  getBeneficiaries,
  getAccountTransactions,
  addBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
} = require('../controllers/accountController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.get('/summary', getAccountSummary)
router.get('/transactions', getCustomerTransactions)
router.get('/:accountNumber/transactions', getAccountTransactions)
router.get('/:accountNumber/beneficiaries', getBeneficiaries)
router.post('/:accountNumber/beneficiaries', addBeneficiary)
router.patch('/:accountNumber/beneficiaries/:beneficiaryId', updateBeneficiary)
router.put('/:accountNumber/beneficiaries/:beneficiaryId', updateBeneficiary)
router.delete('/:accountNumber/beneficiaries/:beneficiaryId', deleteBeneficiary)
router.get('/:accountNumber', getAccountDetails)

module.exports = router
