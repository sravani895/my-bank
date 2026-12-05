const express = require('express')
const { getAuditLogs } = require('../controllers/auditController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.use(authenticateCustomer)
router.get('/', getAuditLogs)

module.exports = router
