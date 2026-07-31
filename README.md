![header](https://capsule-render.vercel.app/api?type=waving&color=0:134E5E,100:71B280&height=200&section=header&text=Inventory%20Management%20System&fontSize=40&fontColor=ffffff&fontAlignY=38&desc=Go%20%7C%20Gin%20%7C%20React%20%7C%20PostgreSQL&descAlignY=58&descSize=18&animation=fadeIn)

# 🏪 Inventory Management System

A full-stack inventory management system built with **Go (Gin)** backend and **React (Bootstrap)** frontend.

---

## 🌟 Features

### Customer Management
- ✅ Create, Read, Update, Delete customers
- ✅ Search customers by name, email, or phone
- ✅ View all customers

### Product Management
- ✅ Create, Read, Update, Delete products
- ✅ Search products by name or category
- ✅ View all products with stock levels

### Stock Management
- ✅ Stock In - Increase product quantity
- ✅ Stock Out - Decrease product quantity
- ✅ Validation - Cannot exceed available stock
- ✅ Transaction history tracking

### Dashboard
- ✅ Total Customers count
- ✅ Total Products count
- ✅ Total Stock quantity
- ✅ Total Transactions count

---

## 🛠️ Tech Stack

### Backend
- **Go** 1.26.5
- **Gin Framework** - HTTP router
- **GORM** - ORM for PostgreSQL
- **PostgreSQL** - Database

### Frontend
- **React** 18
- **React Router** - Navigation
- **Axios** - HTTP client
- **Bootstrap** 5 - UI Framework

### Architecture
- **Layered Architecture** - Clean separation of concerns
- **Singleton Pattern** - Database connection management

---

## 📦 Installation

### Prerequisites
- Go 1.26+
- Node.js 16+
- PostgreSQL 14+

### Backend Setup
```bash
# Clone repository
git clone https://github.com/malith21/inventory-management-system.git
cd inventory-management-system/backend

# Install dependencies
go mod download

# Create .env file
cp .env.example .env
# Update .env with your database credentials

# Run backend
go run cmd/main.go
```

### Frontend Setup
```bash
cd ../frontend
npm install
npm start
```

### Database Setup
```sql
-- Create database
CREATE DATABASE inventory_db;

-- Run SQL scripts
psql -U postgres -d inventory_db -f database.sql
```

---

## 📝 Environment Variables

Create `.env` file in the `backend` directory:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=inventory_db
SERVER_PORT=8080
```

---

## 🚀 Running the Application

### Start Backend Server

```bash
cd backend
go run cmd/main.go
```

Server runs at: `http://localhost:8080`

### Start Frontend Server

```bash
cd frontend
npm start
```

App runs at: `http://localhost:3000`

---

## 📊 API Documentation

### Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/customers | Create customer |
| GET | /api/customers | Get all customers |
| GET | /api/customers/:id | Get customer by ID |
| PUT | /api/customers/:id | Update customer |
| DELETE | /api/customers/:id | Delete customer |

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/products | Create product |
| GET | /api/products | Get all products |
| GET | /api/products/:id | Get product by ID |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Delete product |

### Stock

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/stocks/in | Add stock |
| POST | /api/stocks/out | Remove stock |
| GET | /api/stocks/history | Get transactions |

---

## 📁 Project Structure

```
inventory-management-system/
├── backend/
│   ├── cmd/
│   │   └── main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── model/
│   │   ├── repository/
│   │   ├── routes/
│   │   ├── service/
│   │   └── singleton/
│   ├── .env
│   └── go.mod
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   └── components/
│   ├── public/
│   └── package.json
├── .gitignore
├── database.sql
└── README.md
```

---

## 🔒 Architecture Highlights

### Singleton Pattern
- Database connection initialized once
- Shared across the entire application
- Efficient resource usage

### Layered Architecture
- **Controller** — HTTP request handling
- **Service** — Business logic
- **Repository** — Database operations
- **Model** — Data structures
- **DTO** — Data transfer objects

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

## 📄 License

MIT

---

## 👨‍💻 Author

**Malith Perera**

GitHub: [@malith21](https://github.com/malith21)

---

> 🎉 **GitHub Repository:** [github.com/malith21/inventory-management-system](https://github.com/malith21/inventory-management-system)

![footer](https://capsule-render.vercel.app/api?type=waving&color=0:71B280,100:134E5E&height=100&section=footer)
