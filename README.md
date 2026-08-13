![header](https://capsule-render.vercel.app/api?type=waving&color=0:373B44,100:4286f4&height=200&section=header&text=Inventory%20Management%20System&fontSize=40&fontColor=ffffff&fontAlignY=38&desc=Go%20%7C%20React%20%7C%20Electron%20%7C%20Offline-First%20%7C%20RabbitMQ&descAlignY=58&descSize=18&animation=fadeIn)

# 📦 Inventory Management System

A full-stack, **offline-first** inventory management system built with a Go backend, React frontend, and Electron desktop wrapper. Designed to work seamlessly both online and offline, with automatic data synchronization via RabbitMQ.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                             │
│                                                             │
│   ┌─────────────────────┐    ┌─────────────────────────┐   │
│   │  Web Browser        │    │  Electron Desktop App   │   │
│   │  (React SPA)        │    │  (React + Electron)     │   │
│   │  └─ Direct HTTP API │    │  └─ SQLite (offline)    │   │
│   └─────────────────────┘    └────────────┬────────────┘   │
└────────────────────────────────────────────┼────────────────┘
                                             │ sync (online)
┌────────────────────────────────────────────┼────────────────┐
│                    SERVER LAYER            │                │
│                                            ▼                │
│   ┌──────────────┐    ┌────────────────────────────────┐   │
│   │  PostgreSQL  │◄───│  Go Backend (Gin + GORM)       │   │
│   │  (Primary DB)│    │  └─ REST API                   │   │
│   └──────────────┘    │  └─ JWT Auth                   │   │
│                       │  └─ RabbitMQ Consumer          │   │
│   ┌──────────────┐    └───────────────┬────────────────┘   │
│   │  Redis Cache │◄───────────────────┘                    │
│   └──────────────┘    ┌───────────────┐                    │
│                       │   RabbitMQ    │                    │
│                       │  (Message Bus)│                    │
│                       └───────────────┘                    │
└────────────────────────────────────────────────────────────┘
```

---

## 🌟 Features

### Core Inventory Features
- **Customer Management** — Create, read, update, delete customers with search & pagination
- **Product Management** — Full product catalog with stock tracking
- **Stock Management** — Real-time stock level monitoring and adjustments
- **Transaction History** — Complete audit trail of all inventory movements
- **Dashboard** — Live KPIs: total customers, products, stock, and transactions

### Offline-First Architecture
- Works **100% offline** when running as an Electron desktop app
- All data is stored locally in **SQLite** during offline sessions
- Automatic sync to the PostgreSQL backend when connectivity is restored
- Visual sync status indicator with pending item count
- Manual "Sync Now" button for on-demand synchronization

### Authentication & Security
- **JWT-based authentication** with secure token storage
- Protected routes — all pages require a valid session
- Password hashing with bcrypt
- Middleware-enforced authorization on all API endpoints

---

## 🔧 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **Go 1.26** | Backend language |
| **Gin** | HTTP web framework |
| **GORM** | ORM for PostgreSQL |
| **PostgreSQL** | Primary relational database |
| **Redis** | Response caching / session management |
| **RabbitMQ** (`amqp091-go`) | Async message queue for offline sync |
| **JWT** (`golang-jwt/jwt`) | Authentication tokens |
| **Swagger** (`swaggo`) | Auto-generated API documentation |

### Frontend (Web)
| Technology | Purpose |
|---|---|
| **React 19** | UI framework |
| **React Router v7** | Client-side routing |
| **Axios** | HTTP client |
| **Bootstrap 5** | Base UI components |
| **FontAwesome 7** | Icons |

### Frontend (Desktop / Electron)
| Technology | Purpose |
|---|---|
| **Electron 43** | Desktop app wrapper |
| **SQLite3** | Local offline database |
| **amqplib** | RabbitMQ client for sync |
| **electron-builder** | Cross-platform packaging (.exe, .dmg, .AppImage) |

---

## 📁 Project Structure

```
inventory-management/
├── backend/                    # Go backend
│   ├── cmd/                    # Application entrypoint
│   ├── internal/
│   │   ├── config/             # Environment & DB configuration
│   │   ├── controller/         # HTTP request handlers
│   │   ├── dto/                # Data Transfer Objects
│   │   ├── middleware/         # JWT auth, CORS, logging
│   │   ├── model/              # GORM database models
│   │   ├── repository/         # Database query layer
│   │   ├── routes/             # Route definitions
│   │   ├── service/            # Business logic layer
│   │   ├── cache/              # Redis caching
│   │   └── singleton/          # DB / RabbitMQ connection singletons
│   ├── go.mod
│   └── .env
│
├── frontend/                   # React + Electron frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.js
│   │   │   ├── CustomerList.js
│   │   │   ├── CustomerForm.js
│   │   │   ├── ProductList.js
│   │   │   ├── ProductForm.js
│   │   │   ├── StockManagement.js
│   │   │   ├── TransactionHistory.js
│   │   │   ├── Login.js
│   │   │   └── Register.js
│   │   ├── api/                # API client (HTTP or Electron IPC)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # Business logic helpers
│   │   ├── App.js              # Root component + sidebar layout
│   │   └── index.css           # Global design system
│   ├── electron/
│   │   ├── main.js             # Electron main process + IPC handlers
│   │   ├── preload.js          # Context bridge (renderer ↔ main)
│   │   └── database.js         # SQLite operations & sync queue
│   ├── package.json
│   └── electron-builder.yml
│
└── database.sql                # PostgreSQL schema
```

---

## 🔄 Offline-First Sync Flow

```
User Action (Electron App)
        │
        ▼
  Are we online?
  ┌─────┴──────┐
  │ NO         │ YES
  ▼            ▼
SQLite     Direct HTTP
(local)    API call
  │
  │  (stored with sync_status = 0 / "pending")
  │
  ▼  (when connection restored)
Sync Triggered
  │
  ▼
Read pending records from SQLite
  │
  ▼
Publish message to RabbitMQ
  │   (queue: customers.sync / products.sync / etc.)
  ▼
Go Backend Consumer picks up message
  │
  ▼
INSERT / UPDATE in PostgreSQL
  │
  ▼
Confirm success → mark SQLite record as synced (sync_status = 1)
```

### Sync Queue IPC API (Electron ↔ Main Process)

| IPC Channel | Description |
|---|---|
| `db:getCustomers` | Fetch all customers from SQLite |
| `db:createCustomer` | Save customer locally + queue for sync |
| `db:markCustomerSynced` | Mark record synced after PostgreSQL write |
| `db:getSyncQueue` | List all pending sync items |
| `db:getSyncQueueCount` | Count of items waiting to sync |
| `db:removeFromSyncQueue` | Remove item after successful sync |
| `sync:trigger` | Manually push queue → RabbitMQ → PostgreSQL |
| `sync:checkConnection` | Check backend connectivity |
| `sync:complete` (event) | Emitted when sync finishes with results |

---

## 🐇 RabbitMQ Integration

RabbitMQ acts as the **message broker** between the Electron app and the Go backend, enabling reliable, durable delivery of offline mutations.

### How it works
1. When the Electron app regains connectivity, it reads all `sync_status = 0` rows from SQLite
2. For each pending record, it publishes a JSON message to the appropriate RabbitMQ queue
3. The Go backend has a consumer listening on those queues
4. The consumer processes each message and writes it to PostgreSQL
5. On success, an acknowledgment is sent back; the Electron app marks those SQLite rows as `sync_status = 1`

### Queues
| Queue Name | Purpose |
|---|---|
| `customers.sync` | Offline customer create/update operations |
| `products.sync` | Offline product create/update operations |
| `transactions.sync` | Offline transaction records |

---

## 🗄️ Database Design

### PostgreSQL (Primary — Backend)
Key tables: `users`, `customers`, `products`, `transactions`

### SQLite (Local — Electron Desktop)
Mirrors PostgreSQL schema with an added `sync_status` column:

```sql
-- sync_status: 0 = pending sync, 1 = synced
CREATE TABLE customers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  email       TEXT,
  phone       TEXT,
  sync_status INTEGER DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🚀 Getting Started

### Prerequisites
- **Go** 1.21+
- **Node.js** 18+
- **PostgreSQL** 14+
- **Redis** 6+
- **RabbitMQ** 3.12+ (with management plugin)

### 1. Database Setup
```sql
psql -U postgres -d your_db -f database.sql
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
go mod tidy
go run cmd/main.go
```

### 3. Environment Variables

Create `.env` in the `backend` directory:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_NAME=inventory_db

REDIS_HOST=localhost
REDIS_PORT=6379

RABBITMQ_URL=amqp://guest:guest@localhost:5672/

JWT_SECRET=your_super_secret_key
PORT=8080
```

### 4. Frontend — Web Mode
```bash
cd frontend
npm install
npm start
# Opens at http://localhost:3000
```

### 5. Frontend — Electron Desktop Mode
```bash
cd frontend
npm install
npm run electron:dev
```

### 6. Build Desktop Installer
```bash
npm run electron:build:win    # Windows (.exe)
npm run electron:build:mac    # macOS (.dmg)
npm run electron:build:linux  # Linux (.AppImage)
```

---

## 🌐 REST API Reference

Base URL: `http://localhost:8080/api`

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Register new user | ❌ |
| `POST` | `/auth/login` | Login, receive JWT | ❌ |
| `GET` | `/customers` | List all customers | ✅ |
| `POST` | `/customers` | Create customer | ✅ |
| `PUT` | `/customers/:id` | Update customer | ✅ |
| `DELETE` | `/customers/:id` | Delete customer | ✅ |
| `GET` | `/products` | List all products | ✅ |
| `POST` | `/products` | Create product | ✅ |
| `PUT` | `/products/:id` | Update product | ✅ |
| `DELETE` | `/products/:id` | Delete product | ✅ |
| `GET` | `/stock` | Get stock levels | ✅ |
| `POST` | `/stock/adjust` | Adjust stock quantity | ✅ |
| `GET` | `/transactions` | Transaction history | ✅ |
| `GET` | `/dashboard/stats` | Dashboard KPIs | ✅ |

> 📖 Full interactive API docs: `http://localhost:8080/swagger/index.html`

---

## 🔐 Authentication

All protected endpoints require a `Bearer` token:

```
Authorization: Bearer <your_jwt_token>
```

---

## 📡 Online / Offline Detection

| Event | Behavior |
|---|---|
| **Goes offline** | Toast notification; all writes go to SQLite |
| **Comes back online** | Toast notification + auto-sync triggered |
| **Periodic check** | Every 30 seconds, connectivity is re-verified |
| **Manual sync** | "Sync Now" button in the topbar |

Status indicator in top-right corner:
- 🟢 **Online** — Connected to backend
- 🔴 **Offline** — Working locally
- 📤 **N pending** — Items waiting to sync

---

## 📦 Building & Packaging

| Command | Output |
|---|---|
| `npm run build` | Production React bundle in `build/` |
| `npm run electron:build:win` | Windows NSIS installer in `dist/` |
| `npm run electron:build:mac` | macOS DMG in `dist/` |
| `npm run electron:build:linux` | Linux AppImage in `dist/` |
| `npm run electron:clean` | Remove `dist/` and `build/` |

---

## 👤 Author

**Malith Yasintha**
GitHub: [@malith21](https://github.com/malith21)

---

## 📄 License

This project is licensed under the MIT License.

![footer](https://capsule-render.vercel.app/api?type=waving&color=0:4286f4,100:373B44&height=100&section=footer)
