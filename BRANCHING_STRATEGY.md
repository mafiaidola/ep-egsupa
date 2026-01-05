# Project Branching Strategy & Best Practices

## Recommended Strategy: Separate Repositories

For your situation (MongoDB → Supabase migration), I recommend **separate repositories** rather than branches:

```
Original Repository (MongoDB)          New Repository (Supabase)
├── pharmatrack                        ├── pharmatrack-supabase
│   ├── frontend/ (same)               │   ├── frontend/ (same)
│   ├── backend/ (FastAPI+MongoDB)     │   ├── backend/ (FastAPI+Supabase)
│   └── docs/                          │   └── docs/
```

### Why Separate Repos?

| Approach | Pros | Cons |
|----------|------|------|
| **Separate Repos** ✅ | Clean history, independent deployments | Need to sync common code |
| **Branches** | Single source of truth | Merge conflicts, messy history |
| **Monorepo** | Shared code | Complex build setup |

---

## Step-by-Step Guide

### Step 1: Create New Repository
```bash
# On GitHub, create new repo: pharmatrack-supabase

# Clone current project
git clone https://github.com/mafiaidola/pharmatrack.git pharmatrack-supabase
cd pharmatrack-supabase

# Remove old remote and add new
git remote remove origin
git remote add origin https://github.com/mafiaidola/pharmatrack-supabase.git

# Push to new repo
git push -u origin main
```

### Step 2: Tag Current State
```bash
# In original repo
cd pharmatrack
git tag -a v1.0-mongodb-stable -m "Last stable MongoDB version"
git push origin v1.0-mongodb-stable
```

### Step 3: Create Feature Branch for Migration
```bash
# In new repo
cd pharmatrack-supabase
git checkout -b feature/supabase-migration
```

---

## Code Synchronization Strategy

### Shared Components (Frontend)
Both repos share the same frontend. To sync:

```bash
# In pharmatrack-supabase
git remote add upstream https://github.com/mafiaidola/pharmatrack.git

# Sync frontend changes
git fetch upstream
git checkout main
git merge upstream/main --no-commit --allow-unrelated-histories
# Review changes, keep only frontend updates
```

### Backend Differences
| MongoDB Version | Supabase Version |
|-----------------|------------------|
| Motor (async MongoDB) | supabase-py |
| MongoDB Atlas | Supabase PostgreSQL |
| Flexible schema | SQL migrations |

---

## Migration Checklist

### Phase 1: Setup
- [ ] Create new Supabase project
- [ ] Design SQL schema (see below)
- [ ] Set up environment variables

### Phase 2: Backend Changes
- [ ] Replace Motor with supabase-py
- [ ] Convert MongoDB queries to PostgreSQL
- [ ] Update authentication to Supabase Auth

### Phase 3: Testing
- [ ] Migrate sample data
- [ ] Test all CRUD operations
- [ ] Test transactions

---

## Supabase SQL Schema (Starter)

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(200),
    role VARCHAR(50) NOT NULL CHECK (role IN ('super_admin', 'gm', 'manager', 'accountant', 'medical_rep')),
    manager_id UUID REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clinics table
CREATE TABLE clinics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    address TEXT,
    doctor_name VARCHAR(200),
    phone VARCHAR(50),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    sku VARCHAR(50),
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number SERIAL,
    clinic_id UUID REFERENCES clinics(id),
    medical_rep_id UUID REFERENCES users(id),
    status VARCHAR(50) DEFAULT 'pending_approval',
    subtotal DECIMAL(12, 2),
    discount_value DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(12, 2),
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL
);

-- Visits table
CREATE TABLE visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number SERIAL,
    clinic_id UUID REFERENCES clinics(id),
    medical_rep_id UUID REFERENCES users(id),
    visit_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    visit_reason VARCHAR(100),
    visit_result VARCHAR(100),
    notes TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    status VARCHAR(50) DEFAULT 'completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## Best Practices Summary

1. **Keep original repo stable** - No major changes
2. **Use semantic versioning** - Tag releases
3. **Document everything** - README in each folder
4. **Separate concerns** - API changes don't affect frontend
5. **Automate testing** - CI/CD for both repos
