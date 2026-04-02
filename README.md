# Finance Data Processing and Access Control Backend

A RESTful backend API for a finance dashboard system. Supports user management with role-based access control, financial record CRUD, and dashboard analytics — built with **Node.js**, **Express**, and **SQLite**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express |
| Database | SQLite (via `better-sqlite3`) |
| Auth | JWT (jsonwebtoken) + bcrypt |
| Validation | express-validator |
| Rate Limiting | express-rate-limit |
| Testing | Jest + supertest |

---

## Getting Started

### Prerequisites

- Node.js v18+ installed
- No other dependencies required (SQLite is bundled)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file (a working .env is already provided)
cp .env.example .env
```

### Running the Server

```bash
# Development mode (with auto-restart on file changes)
npm run dev

# Production
npm start
```

Server starts at `http://localhost:3000`.

### Seed Demo Data

Populate the database with 3 demo users and 24 financial records:

```bash
npm run seed
```

**Demo credentials after seeding:**

| Role | Email | Password |
|---|---|---|
| Admin | admin@finance.dev | admin123 |
| Analyst | analyst@finance.dev | analyst123 |
| Viewer | viewer@finance.dev | viewer123 |

### Running Tests

```bash
npm test
```

Tests use an in-memory SQLite database — no setup needed, no data written to disk.

---

## Project Structure

```
src/
├── app.js                    # Express app (middleware + routes)
├── server.js                 # Entry point
├── config/
│   └── database.js           # SQLite init, schema creation
├── middleware/
│   ├── auth.js               # JWT authentication
│   ├── rbac.js               # Role-based access control
│   ├── validate.js           # Validation error handler
│   └── errorHandler.js       # Global error handler
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── record.routes.js
│   └── dashboard.routes.js
├── controllers/              # Thin request/response handlers
└── services/                 # Business logic (auth, user, record, dashboard)
tests/                        # Jest + supertest integration tests
seed.js                       # Demo data seeder
```

---

## Role Permissions

| Action | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| View financial records | ✅ | ✅ | ✅ |
| View dashboard summary | ✅ | ✅ | ✅ |
| View category totals | ✅ | ✅ | ✅ |
| View recent activity | ✅ | ✅ | ✅ |
| View monthly/weekly trends | ❌ | ✅ | ✅ |
| Create/Update/Delete records | ❌ | ❌ | ✅ |
| Manage users (list/update/deactivate) | ❌ | ❌ | ✅ |

---

## API Reference

All protected endpoints require the header:
```
Authorization: Bearer <jwt_token>
```

All responses follow a consistent shape:
```json
{ "success": true,  "data": { ... } }
{ "success": false, "error": { "message": "...", "details": [...] } }
```

---

### Auth

#### `POST /api/auth/register`
Register a new user.

**Body:**
```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "secret123",
  "role": "viewer"
}
```
`role` defaults to `viewer`. Valid values: `viewer`, `analyst`, `admin`.

#### `POST /api/auth/login`
Authenticate and receive a JWT token.

**Body:**
```json
{ "email": "alice@example.com", "password": "secret123" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": { "id": 1, "username": "alice", "role": "viewer" }
  }
}
```

#### `GET /api/auth/me` 🔒
Return the currently authenticated user's profile.

---

### Users *(Admin only)*

#### `GET /api/users`
List all users. Supports filters: `?role=analyst&status=active&page=1&limit=20`

#### `GET /api/users/:id`
Get a single user by ID.

#### `PUT /api/users/:id`
Update a user's role and/or status.

**Body (all fields optional):**
```json
{ "role": "analyst", "status": "inactive" }
```

#### `DELETE /api/users/:id`
Deactivates (soft-disables) a user. An admin cannot deactivate their own account.

---

### Financial Records

#### `POST /api/records` *(Admin only)*
Create a new record.

**Body:**
```json
{
  "amount": 50000,
  "type": "income",
  "category": "Salary",
  "date": "2026-01-01",
  "description": "January salary"
}
```
- `amount` must be a positive number
- `type` must be `income` or `expense`
- `date` must be ISO 8601 (`YYYY-MM-DD`)

#### `GET /api/records` 🔒
List records. Supports filters and pagination:

| Query Param | Description | Example |
|---|---|---|
| `type` | `income` or `expense` | `?type=income` |
| `category` | Exact match | `?category=Salary` |
| `startDate` | From date (inclusive) | `?startDate=2026-01-01` |
| `endDate` | To date (inclusive) | `?endDate=2026-03-31` |
| `page` | Page number (default 1) | `?page=2` |
| `limit` | Results per page (default 20) | `?limit=50` |

**Response:**
```json
{
  "success": true,
  "data": {
    "records": [...],
    "total": 42,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

#### `GET /api/records/:id` 🔒
Get a single record by ID.

#### `PUT /api/records/:id` *(Admin only)*
Update any field of a record.

#### `DELETE /api/records/:id` *(Admin only)*
Soft-delete a record (sets `deleted_at`; does not physically remove it).

---

### Dashboard

#### `GET /api/dashboard/summary` 🔒
Returns overall financial totals.

**Response:**
```json
{
  "data": {
    "total_income": 160000,
    "total_expenses": 43000,
    "net_balance": 117000,
    "total_records": 6
  }
}
```

#### `GET /api/dashboard/category-totals` 🔒
Returns totals grouped by category and type.

**Response:**
```json
{
  "data": [
    { "category": "Salary", "type": "income", "total": 155000, "count": 2 },
    { "category": "Rent",   "type": "expense","total": 38000,  "count": 2 }
  ]
}
```

#### `GET /api/dashboard/recent` 🔒
Most recent records. Supports `?limit=10` (max 50).

#### `GET /api/dashboard/trends/monthly` *(Analyst + Admin)*
Monthly income/expense aggregates. Supports `?months=12` (default 12, max 24).

**Response:**
```json
{
  "data": [
    { "month": "2026-01", "income": 90000, "expenses": 25000, "count": 4 },
    { "month": "2026-02", "income": 70000, "expenses": 18000, "count": 2 }
  ]
}
```

#### `GET /api/dashboard/trends/weekly` *(Analyst + Admin)*
Weekly aggregates. Supports `?weeks=8` (default 8, max 52).

---

## Error Handling

| Status | Meaning |
|---|---|
| 400 | Validation failed — see `error.details` array |
| 401 | Missing or invalid/expired token |
| 403 | Insufficient role permissions |
| 404 | Resource not found |
| 409 | Conflict (e.g. duplicate email/username) |
| 429 | Rate limit exceeded (100 req / 15 min per IP) |
| 500 | Internal server error |

---

## Database Schema

**`users`**

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER | PK, autoincrement |
| `username` | TEXT | Unique |
| `email` | TEXT | Unique |
| `password_hash` | TEXT | bcrypt hash |
| `role` | TEXT | `viewer` / `analyst` / `admin` |
| `status` | TEXT | `active` / `inactive` |
| `created_at` | TEXT | UTC datetime |
| `updated_at` | TEXT | UTC datetime |

**`records`**

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER | PK, autoincrement |
| `amount` | REAL | Must be > 0 |
| `type` | TEXT | `income` / `expense` |
| `category` | TEXT | Free text |
| `date` | TEXT | YYYY-MM-DD |
| `description` | TEXT | Optional |
| `created_by` | INTEGER | FK → `users.id` |
| `created_at` | TEXT | UTC datetime |
| `updated_at` | TEXT | UTC datetime |
| `deleted_at` | TEXT | NULL = not deleted |

---

## Assumptions

1. **Authentication is token-based (JWT)**: No session storage is used. Tokens are stateless and expire per `JWT_EXPIRES_IN` in `.env`.
2. **User self-registration is allowed**: Any user can register. The `role` field can be set during registration (in a production system this would be admin-only).
3. **Soft deletes only**: Neither users nor records are physically removed from the database.
4. **Category is free text**: No predefined category list — callers supply any string. The dashboard groups by whatever categories exist in the data.
5. **SQLite is sufficient for assessment**: For production, this would be replaced by PostgreSQL or MySQL.
6. **Rate limiting**: Set to 100 requests per 15 minutes for demonstration. Production values would differ per endpoint.
