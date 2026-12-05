require('dotenv').config()

const { createApp } = require('./src/app')
const { connectDatabase } = require('./src/config/db')
const { seedCustomers } = require('./src/seed/seedData')

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  await connectDatabase()

  if (process.env.SEED_ON_START !== 'false') {
    await seedCustomers()
  }

  const app = createApp()
  app.listen(PORT, () => {
    console.log(`MyBank API server listening on port ${PORT}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start MyBank API server:', error)
  process.exit(1)
})
