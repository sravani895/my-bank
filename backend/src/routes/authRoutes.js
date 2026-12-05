const express = require('express')
const {
  loginCustomer,
  getCurrentCustomer,
} = require('../controllers/authController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.post('/login', loginCustomer)
router.get('/me', authenticateCustomer, getCurrentCustomer)

module.exports = router
