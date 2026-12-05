const express = require('express')
const {
  sendTransferOtp,
  verifyTransferOtp,
} = require('../controllers/otpController')

const router = express.Router()

router.post('/', sendTransferOtp)
router.post('/verify', verifyTransferOtp)

module.exports = router
