# MedTrack System Architecture

## Overview

MedTrack is a pharmaceutical sales tracking system designed for medical representatives to manage clinic visits, orders, and expenses.

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.x | UI framework |
| Tailwind CSS | 3.x | Styling |
| shadcn/ui | - | Component library |
| React Router | 6.x | Routing |
| Axios | 1.x | HTTP client |
| Recharts | 2.x | Charts |
| date-fns | 2.x | Date utilities |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| FastAPI | 0.100+ | REST API framework |
| Motor | 3.x | Async MongoDB driver |
| Pydantic | 2.x | Data validation |
| PyJWT | 2.x | JWT authentication |
| Passlib | 1.7+ | Password hashing (bcrypt) |
| APScheduler | 3.x | Background jobs |
| Boto3 | 1.x | AWS S3 uploads |

### Database
| Technology | Purpose |
|------------|---------|
| MongoDB Atlas | Cloud database |
| Collections | 18 total (see below) |

---

## System Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │   Web App    │  │  Mobile PWA  │  │   Admin UI   │               │
│  │  (React)     │  │  (React)     │  │   (React)    │               │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘               │
└─────────┼─────────────────┼─────────────────┼───────────────────────┘
          │                 │                 │
          └─────────────────┼─────────────────┘
                            │ HTTPS/REST
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                           API LAYER                                  │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      FastAPI Server                             │ │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌──────────┐  │ │
│  │  │  Auth   │ │ Visits  │ │ Orders  │ │Clinics  │ │Accounting│  │ │
│  │  │ Module  │ │ Module  │ │ Module  │ │ Module  │ │  Module  │  │ │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └──────────┘  │ │
│  └────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                   │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    MongoDB Atlas                                │ │
│  │  users | clinics | visits | orders | products | invoices | ... │ │
│  └────────────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      AWS S3                                     │ │
│  │              (File uploads, receipts, images)                   │ │
│  └────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Users Collection
```javascript
{
  id: "uuid",
  username: "string",
  password_hash: "bcrypt hash",
  full_name: "string",
  email: "string",
  role: "super_admin|gm|manager|accountant|medical_rep",
  manager_id: "uuid (optional)",
  line_id: "uuid (optional)",
  area_id: "uuid (optional)",
  is_active: true,
  gps_enabled: false,
  created_at: "datetime"
}
```

### Visits Collection
```javascript
{
  id: "uuid",
  serial_number: 5001,
  clinic_id: "uuid",
  medical_rep_id: "uuid",
  visit_date: "datetime",
  visit_reason: "follow_up|product_demo|place_order|...",
  visit_result: "successful|needs_follow_up|...",
  notes: "string",
  latitude: 30.0444,
  longitude: 31.2357,
  embedded_order: { ... },  // Optional order within visit
  status: "completed|verified"
}
```

### Orders Collection
```javascript
{
  id: "uuid",
  serial_number: 1001,
  clinic_id: "uuid",
  medical_rep_id: "uuid",
  products: [{ product_id, quantity, price }],
  subtotal: 1000,
  discount_type: "percentage|fixed",
  discount_value: 10,
  total_amount: 900,
  status: "pending_approval|approved|rejected|delivered",
  payment_status: "unpaid|partial|full"
}
```

---

## API Modules

### Authentication (`/api/auth/`)
- POST `/login` - User login, returns JWT
- POST `/logout` - Session termination
- GET `/me` - Current user info

### Users (`/api/users/`)
- CRUD operations for user management
- Role-based access control

### Clinics (`/api/clinics/`)
- Clinic registration and management
- GPS coordinates tracking

### Visits (`/api/visits/`)
- Visit logging with GPS
- Embedded order creation
- Visit verification

### Orders (`/api/orders/`)
- Order creation and status management
- Approval workflow
- Invoice generation trigger

### Accounting (`/api/accounting/`)
- Invoice management
- Payment recording
- Financial reports

---

## Security

### Authentication
- JWT tokens (24-hour expiration)
- Bcrypt password hashing
- Session tracking with GPS logging

### Authorization
- Role-based access control (RBAC)
- Endpoint-level permissions
- Manager hierarchy enforcement

### Data Protection
- HTTPS in production
- MongoDB Atlas encryption
- Sensitive data not logged

---

## Deployment

### Current Setup
- **Frontend**: Vercel (auto-deploy from main)
- **Backend**: Railway or local
- **Database**: MongoDB Atlas (free tier)

### Environment Configs
- Development: `localhost:3000` + `localhost:8001`
- Production: Custom domain + Railway

---

## Performance Optimizations

1. **Database Indexes** - Run `create_indexes.py`
2. **Pagination** - All list endpoints support pagination
3. **Caching** - Browser-side caching for static data
4. **Lazy Loading** - Components loaded on demand
