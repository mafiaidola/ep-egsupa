# MedTrack System - Developer Onboarding Guide

Welcome to MedTrack! This guide will help you understand the system and get started quickly.

## 📋 Quick Start (5 minutes)

### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB Atlas account (or local MongoDB)

### Setup
```bash
# 1. Clone repository
git clone https://github.com/mafiaidola/pharmatrack.git
cd pharmatrack

# 2. Backend setup
cd backend
pip install -r requirements.txt
cp .env.example .env  # Edit with your MongoDB URL

# 3. Frontend setup
cd ../frontend
npm install

# 4. Start development
# Terminal 1: Backend
cd backend && python server.py

# Terminal 2: Frontend
cd frontend && npm start
```

### Default Login
- **Username:** `admin`
- **Password:** `admin123`

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        FRONTEND                               │
│  React 18 + Tailwind CSS + shadcn/ui                         │
│  Port: 3000                                                   │
└──────────────────────┬───────────────────────────────────────┘
                       │ HTTP/REST
                       ▼
┌──────────────────────────────────────────────────────────────┐
│                        BACKEND                                │
│  FastAPI + Motor (async MongoDB driver)                      │
│  Port: 8001                                                   │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────┐
│                      DATABASE                                 │
│  MongoDB Atlas (Cloud) or Local MongoDB                      │
│  Database: medtrack                                          │
└──────────────────────────────────────────────────────────────┘
```

---

## 👥 User Roles

| Role | Arabic | Permissions |
|------|--------|-------------|
| `super_admin` | المدير العام | Full system access, settings, users management |
| `gm` | المدير التنفيذي | View all data, approve orders, manage teams |
| `manager` | مدير الخط | Manage medical reps, approve orders/expenses |
| `accountant` | المحاسب | View approved orders, manage invoices/payments |
| `medical_rep` | المندوب الطبي | Log visits, create orders, manage own clinics |

### Role Hierarchy
```
super_admin
    └── gm
        └── manager
            └── medical_rep
            
accountant (separate branch - finance only)
```

---

## 📁 Project Structure

```
pharmatrack/
├── frontend/               # React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts (Auth, Language)
│   │   ├── utils/          # Utilities (api.js, gps.js)
│   │   └── i18n/           # Translations (AR/EN)
│   └── package.json
│
├── backend/                # FastAPI application
│   ├── server.py           # Main server (all endpoints)
│   ├── requirements.txt    # Python dependencies
│   ├── .env                # Environment variables
│   └── *.py                # Utility scripts
│
└── docs/                   # Documentation
```

---

## 📊 Database Collections

| Collection | Purpose |
|------------|---------|
| `users` | User accounts and authentication |
| `clinics` | Medical clinics/doctors |
| `visits` | Medical rep visit logs |
| `orders` | Product orders from clinics |
| `products` | Product catalog |
| `invoices` | Generated invoices |
| `payments` | Payment records |
| `expenses` | Medical rep expense claims |
| `gps_logs` | GPS tracking data |
| `notifications` | User notifications |

---

## 🔄 Core Workflows

### 1. Visit Workflow
```
Medical Rep creates visit → Logs GPS location → 
Optional: Creates embedded order → Order goes to Manager →
Manager approves/rejects → Invoice generated (if approved)
```

### 2. Order Approval Flow
```
DRAFT → PENDING_APPROVAL → [Manager] → APPROVED/REJECTED
                                            ↓
                                        PROCESSING → SHIPPED → DELIVERED
```

### 3. Expense Claim Flow
```
Medical Rep submits expense → PENDING → Manager reviews → APPROVED/REJECTED
```

---

## 🛠️ Development Commands

```bash
# Backend
python server.py                    # Start server
python create_indexes.py            # Create DB indexes
python reset_admin_password.py      # Reset/create admin user

# Frontend
npm start                           # Development server
npm run build                       # Production build
npm test                            # Run tests
```

---

## 🌐 Environment Variables

### Backend (.env)
```env
MONGO_URL=mongodb+srv://...         # MongoDB connection string
DB_NAME=medtrack                    # Database name
JWT_SECRET=your-secret-key          # JWT signing key
AWS_ACCESS_KEY_ID=...               # Optional: S3 for uploads
AWS_SECRET_ACCESS_KEY=...           # Optional: S3 for uploads
```

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=http://localhost:8001  # Backend URL
```

---

## 📞 API Quick Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login` | POST | User login |
| `/api/visits` | GET/POST | List/Create visits |
| `/api/orders` | GET/POST | List/Create orders |
| `/api/clinics` | GET/POST | List/Create clinics |
| `/api/products` | GET/POST | List/Create products |
| `/api/dashboard/stats` | GET | Dashboard statistics |

---

## 🚀 Next Steps

1. Run the setup commands above
2. Login with admin credentials
3. Explore the Dashboard
4. Create a test clinic and visit
5. Review the code structure

**Need help?** Check [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design.
