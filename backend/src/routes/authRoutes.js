const express = require('express')
const { loginCustomer } = require('../controllers/authController')

const router = express.Router()

router.post('/login', loginCustomer)

module.exports = router
