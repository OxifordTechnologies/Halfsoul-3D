# HALF SOUL — Local Development & Production Setup Guide

## 1. Database Setup (WAMP / MySQL)
1. Start **WAMP Server** and ensure MySQL is running on `127.0.0.1:3306`.
2. Import `halfsoul/backend/src/database/schema.sql` using phpMyAdmin or MySQL CLI:
   ```sql
   SOURCE d:/Half soul 3D/halfsoul/backend/src/database/schema.sql;
   ```

## 2. Backend Setup (`http://localhost:5000`)
```bash
cd halfsoul/backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

## 3. Frontend Setup (`http://localhost:3000`)
```bash
cd halfsoul/frontend
cp .env.example .env.local
npm install
npm run dev
```

## 4. Admin Dashboard
- Visit `http://localhost:3000/admin`
- Default seeded admin: `admin@halfsoul.com` / `HalfSoul@2026` (change immediately in production).
