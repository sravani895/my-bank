const mongoose = require('mongoose')

async function connectDatabase(mongoUri = process.env.MONGODB_URI) {
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not configured.')
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  await mongoose.connect(mongoUri)
  return mongoose.connection
}

module.exports = { connectDatabase }
