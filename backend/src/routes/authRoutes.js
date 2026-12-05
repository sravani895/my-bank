const express = require('express')
const {
  registerCustomer,
  loginCustomer,
  getCurrentCustomer,
} = require('../controllers/authController')
const { authenticateCustomer } = require('../middleware/authMiddleware')

const router = express.Router()

router.post('/register', registerCustomer)
router.post('/login', loginCustomer)
router.get('/me', authenticateCustomer, getCurrentCustomer)

module.exports = router
