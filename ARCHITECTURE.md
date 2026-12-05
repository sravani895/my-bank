# MyBank — Design & Architecture Document

## 1. Overview
MyBank is a single-page online banking customer portal built with React and Vite. It implements five core customer workflows:
1. **Customer Login** with field and credential validation
2. **Account Summary** displaying consolidated and per-account balances (`Savings` / `Current`)
3. **Account Details** showing account metadata and the last 10 transactions (`CR` / `DR`)
4. **View All Beneficiaries** per account with search filtering
5. **Fund Transfer** with third-party email OTP confirmation and live balance updates

All displayed account numbers are masked with `X` (preserving only the last 4 digits, e.g., `XXXX XXXX 3471`) across every screen, while full account numbers remain internal identifiers for routing, lookups, and transfers.

---

## 2. Technology Stack

### Frontend (`frontend/`)
| Layer | Technology | Version (`package.json`) | Purpose |
| --- | --- | --- | --- |
| UI Framework | `react`, `react-dom` | `^19.3.1` | Component rendering and local state |
| Routing | `react-router-dom` | `^7.18.7` | Client-side routing and protected routes |
| HTTP Client | `axios` | `^1.22.0` | REST calls when API env vars are configured |
| Icons | `lucide-react` | `^1.87.0` | Banking and form UI icons |
| Build Tool | `vite`, `@vitejs/plugin-react` | `^8.4.0` / `^6.3.0` | Dev server and production bundling |
| Linter | `eslint` | `^10.15.0` | Static checks (`js`, `react-hooks`, `react-refresh`) |

### Backend (`backend/`)
- `backend/package.json` declares `express`, `mysql2`, `jsonwebtoken`, `cors`, and `dotenv`.
- No server entry file is implemented yet; therefore, the frontend operates standalone against a `localStorage`-persisted demo store by default and switches to HTTP endpoints automatically when `VITE_API_URL` and `VITE_OTP_API_URL` are set.

---

## 3. Repository Structure

```text
my-bank/
├── .gitignore
├── ARCHITECTURE.md
├── backend/
│   ├── package.json
│   └── package-lock.json
└── frontend/
    ├── index.html
    ├── eslint.config.js
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx                  # React entry point (mounts App)
        ├── App.jsx                   # Router, session state, route guards
        ├── index.css                 # Application design tokens & styles
        ├── components/
        │   └── Layout.jsx            # Header, nav links, user badge, logout, footer
        ├── pages/
        │   ├── Login.jsx             # Customer ID + Password login & validation
        │   ├── AccountSummary.jsx    # Consolidated balance & account cards
        │   ├── AccountDetails.jsx    # Account info & last 10 transactions
        │   ├── Beneficiaries.jsx     # Account beneficiaries list & search
        │   └── FundTransfer.jsx      # 3-step transfer + email OTP confirmation
        ├── services/
        │   └── authService.js        # Validation, API/demo data access, localStorage persistence
        └── utils/
            └── formatters.js         # Currency formatting & account number masking
```

---

## 4. High-Level Architecture

```mermaid
flowchart TD
    User["Customer Browser"] --> Router["App.jsx (BrowserRouter + Route Guards)"]
    Router --> Layout["Layout.jsx (Shell & Navigation)"]
    Layout --> Login["Login.jsx"]
    Layout --> Summary["AccountSummary.jsx"]
    Layout --> Details["AccountDetails.jsx"]
    Layout --> Beneficiaries["Beneficiaries.jsx"]
    Layout --> Transfer["FundTransfer.jsx"]

    Login --> Service["authService.js"]
    Summary --> Service
    Details --> Service
    Beneficiaries --> Service
    Transfer --> Service

    Summary --> Formatters["formatters.js"]
    Details --> Formatters
    Beneficiaries --> Formatters
    Transfer --> Formatters

    Service -->|"VITE_API_URL unset"| LocalDB["localStorage (mybank_accounts_db_v1 & mybank_customer_session)"]
    Service -->|"VITE_API_URL set"| BackendAPI["Backend REST API (axios)"]
    Service -->|"VITE_OTP_API_URL set"| OtpAPI["Third-Party Email OTP API (axios)"]
```

### Architectural Layers
1. **Routing & State Coordination (`App.jsx`)**:
   - Holds the authenticated `session` (`{ token, customer }`) initialized synchronously via `getStoredSession()`.
   - Provides `handleLoginSuccess`, `handleCustomerUpdate`, and `handleLogout` callbacks to child pages and `Layout`.
   - Protects all authenticated routes by redirecting unauthenticated requests to `/login`.
2. **Presentation Layer (`components/` & `pages/`)**:
   - Pure React functional components using Hooks (`useState`, `useEffect`, `useParams`, `useSearchParams`, `useNavigate`).
   - All display formatting (`formatCurrency`, `maskAccountNumber`) is centralized in `src/utils/formatters.js`.
3. **Service & Persistence Layer (`services/authService.js`)**:
   - Encapsulates input validation (`validateLoginFields`, `validateTransferFields`), data retrieval (`getAccountSummary`, `getAccountDetails`, `getBeneficiaries`), OTP generation/request (`requestTransferOtp`), and transaction execution (`completeFundTransfer`).
   - Acts as an adapter between remote REST endpoints (`axios`) and the local demo database (`localStorage`).

---

## 5. Routing & Access Control (`App.jsx`)

| Route | Component | Auth Requirement | Behavior |
| --- | --- | --- | --- |
| `/login` | `Login` | Public (redirects if authenticated) | Redirects to `/account-summary` if session exists |
| `/account-summary` | `AccountSummary` | Protected | Redirects to `/login` if unauthenticated |
| `/account-details/:accountNumber` | `AccountDetails` | Protected | Loads selected account details & last 10 transactions |
| `/account-details/:accountNumber/beneficiaries` | `Beneficiaries` | Protected | Loads beneficiaries scoped to `:accountNumber` |
| `/beneficiaries` | `Beneficiaries` | Protected | Loads beneficiaries with account switcher |
| `/fund-transfer` | `FundTransfer` | Protected | Supports optional `?account=` and `?beneficiary=` query params |
| `/account` | `Navigate` | Redirect | Redirects to `/account-summary` or `/login` |
| `*` | `Navigate` | Fallback | Redirects to `/account-summary` or `/login` |

---

## 6. End-to-End User Flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant L as Login.jsx
    participant AS as authService.js
    participant S as AccountSummary.jsx
    participant D as AccountDetails.jsx
    participant B as Beneficiaries.jsx
    participant FT as FundTransfer.jsx

    C->>L: Enter Customer ID & Password
    L->>AS: validateLoginFields() + loginCustomer()
    AS-->>L: Session { token, customer }
    L->>S: Navigate /account-summary
    S->>AS: getAccountSummary({ customerId, token })
    AS-->>S: Accounts (Savings / Current) with masked numbers
    C->>D: Click account card (/account-details/:accountNumber)
    D->>AS: getAccountDetails({ customerId, accountNumber, token })
    AS-->>D: Account metadata + last 10 transactions (CR/DR)
    C->>B: Click View All Beneficiaries
    B->>AS: getBeneficiaries({ customerId, accountNumber, token })
    AS-->>B: Beneficiary Name + masked Destination Account Number
    C->>FT: Click Transfer Funds (/fund-transfer?account=...&beneficiary=...)
    FT->>AS: validateTransferFields() + requestTransferOtp({ email })
    AS-->>FT: OTP Challenge { otp, email, transactionRef, expiresAt }
    C->>FT: Enter OTP & Confirm
    FT->>AS: completeFundTransfer(...)
    AS-->>FT: Receipt + updated source & beneficiary balances
```

---

## 7. Module & Component Design

### `src/utils/formatters.js`
- `formatCurrency(amount, currency = 'INR')`: Formats monetary values using `Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: 2 })`.
- `maskAccountNumber(accountNumber)`: Replaces all leading digits with `'X'` while preserving formatting spaces and keeping the final 4 digits visible (if 4 or fewer digits, masks all digits with `'X'`).

### `src/pages/Login.jsx`
- Controlled inputs for `customerId` and `password` (with show/hide password toggle) plus a **Fill Demo** helper (`CUST1001` / `Password@123`).
- Validates inputs via `validateLoginFields`:
  - `customerId`: required, must match `/^[A-Za-z0-9_-]{4,20}$/`.
  - `password`: required, minimum 6 characters.
- Displays field-level errors (`aria-invalid`, `aria-describedby`) and a form-level alert (`role="alert"`) on authentication failure.

### `src/pages/AccountSummary.jsx`
- Calls `getAccountSummary` on mount and calculates **Total Available Balance** across all customer accounts.
- Renders clickable cards linking to `/account-details/:accountNumber`, displaying:
  - **Account Holder Name**
  - **Account Type** (`Savings` / `Current`)
  - **Account Number** (masked via `maskAccountNumber`)
  - **Available Balance**

### `src/pages/AccountDetails.jsx`
- Reads `:accountNumber` from route params and fetches details via `getAccountDetails`.
- Displays **Account Number** (masked), **Available Balance**, **Account Creation Date**, and **Account Status**.
- Renders **Last 10 Transactions** (sorted descending by `transactionDate`, sliced to 10 in `getLastTenTransactions`) with columns:
  1. **Account Number** (masked, falling back to `account.accountNumber`)
  2. **Amount** (`+` credit / `-` debit formatting)
  3. **Remarks**
  4. **Transaction Date**
  5. **Transaction Type (CR/DR)** (`CR` / `DR` badge)

### `src/pages/Beneficiaries.jsx`
- Supports both `/beneficiaries` and `/account-details/:accountNumber/beneficiaries`.
- Includes an account selector (`Savings` / `Current` with masked numbers), live search by beneficiary name or masked/unmasked destination account number, and a table displaying **Beneficiary Name**, masked **Destination Account Number**, **Bank**, and a **Transfer Funds** shortcut link.

### `src/pages/FundTransfer.jsx`
Implements a three-step state machine:
1. **Transfer Details Form**: Source account selector, beneficiary selector, transfer amount, and comments/remarks. Validated with `validateTransferFields` (positive amount, `amount <= availableBalance`, required remarks up to 120 chars).
2. **OTP Verification**: Calls `requestTransferOtp({ email })`. When `VITE_OTP_API_URL` is not configured, simulates the third-party email response by generating a 6-digit OTP with a 5-minute expiry (`Date.now() + 5 * 60 * 1000`) and showing a simulated email preview card. Supports **Resend OTP** and **Edit Transfer Details**.
3. **Confirmation Receipt**: Calls `completeFundTransfer(...)` to validate OTP match/expiry, record the debit/credit updates, update `App` session state via `onCustomerUpdate`, and display the receipt with updated balances.

---

## 8. Data Model & Persistence (`authService.js`)

### Storage Keys (`localStorage`)
- `mybank_customer_session`: Stores `{ token, customer }` for the active logged-in customer.
- `mybank_accounts_db_v1`: Seeded from `INITIAL_DEMO_CUSTOMERS` (`CUST1001` Aarav Sharma and `CUST1002` Priya Nair) and updated on every completed fund transfer so changes persist across reloads and customer logins.

### Entity Structure
- **Customer**: `{ customerId, password (stripped via sanitizeCustomer), fullName, email, accounts[] }`
- **Account**: `{ accountNumber, accountHolderName, accountType ('Savings' | 'Current'), availableBalance, currency, accountCreationDate, branch, ifscCode, status, transactions[], beneficiaries[] }`
- **Transaction**: `{ id, accountNumber, amount, remarks, transactionDate, transactionType ('CR' | 'DR') }`
- **Beneficiary**: `{ id, destinationAccountNumber, beneficiaryName, bankName }`

### Internal MyBank Cross-Account Updates
During `completeFundTransfer`, after debiting the sender's account and appending a `DR` transaction, `authService.js` scans all accounts in `mybank_accounts_db_v1` for `destinationAccountNumber`. If the beneficiary holds a MyBank account (e.g., `CUST1001` transferring to `Priya Nair` `5184 2209 7612`), that recipient account's `availableBalance` is credited immediately and a corresponding `CR` transaction is prepended.

---

## 9. External API Integration Contract

When `VITE_API_URL` and/or `VITE_OTP_API_URL` are configured in the frontend environment, `authService.js` issues the following `axios` requests:

| Operation | Method & URL | Request Payload / Params | Expected Response |
| --- | --- | --- | --- |
| Login | `POST ${VITE_API_URL}/api/auth/login` | `{ customerId, password }` | `{ token, customer }` |
| Account Summary | `GET ${VITE_API_URL}/api/accounts/summary` | Query: `customerId`; Header: `Bearer <token>` | `{ customerId, fullName, email, accounts }` |
| Account Details | `GET ${VITE_API_URL}/api/accounts/:accountNumber` | Query: `customerId`; Header: `Bearer <token>` | Account object with `transactions[]` |
| Beneficiaries | `GET ${VITE_API_URL}/api/accounts/:accountNumber/beneficiaries` | Query: `customerId`; Header: `Bearer <token>` | `{ accountNumber, accountType, accountHolderName, beneficiaries[] }` |
| Third-Party OTP | `POST ${VITE_OTP_API_URL}` | `{ email }` | `{ otp }` (or raw OTP string) |
| Fund Transfer | `POST ${VITE_API_URL}/api/transfers` | `{ customerId, sourceAccountNumber, destinationAccountNumber, amount, remarks, otp }` | Transfer receipt object |

---

## 10. Verification & Build Checks
- `npm run lint` in `frontend/`: Verified ESLint passes with 0 errors and 0 warnings.
- `npm run build` in `frontend/`: Verified Vite production bundling outputs cleanly to `frontend/dist/`.
