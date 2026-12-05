.env.example
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/mybank
JWT_SECRET=mybank-local-dev-jwt-secret-change-in-prod
JWT_EXPIRES_IN=1h
CLIENT_ORIGIN=http://localhost:5173
Next Step to Log In from the Browser UI
Restart your Vite dev server in the terminal running frontend (Ctrl+C, then npm run dev) so Vite picks up VITE_API_URL=http://localhost:5000.
Open http://localhost:5173/login and test with the seeded MongoDB credentials:
Active: CUST1001 / Password@123 (or CUST1002 / MyBank@2026) → logs in to Account Summary
Inactive: CUST1003 / Inactive@2026 → blocked with the inactive account error banner
