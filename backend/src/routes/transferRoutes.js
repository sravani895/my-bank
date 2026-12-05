const express = require('express')
const { completeFundTransfer } = require('../controllers/transferController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.post('/', completeFundTransfer)

module.exports = router
