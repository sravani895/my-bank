const express = require('express')
const {
  completeFundTransfer,
  getTransferHistory,
} = require('../controllers/transferController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.get('/', getTransferHistory)
router.post('/', completeFundTransfer)

module.exports = router
