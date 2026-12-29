# BrioSolve

**BrioSolve** is a full-stack reverse service marketplace connecting customers with verified local professionals through competitive bidding, escrow payments, real-time chat and calls, and AI assistance.

🌐 **Live Site:** [https://briosolve.fahadshop.online](https://briosolve.fahadshop.online)

---

## Key Features

- **Customer Portal:** Post service requests with photos and location, compare competitive provider quotations, pay securely via Razorpay escrow, track bookings, and leave reviews.
- **Provider Portal:** Discover nearby service requests, submit and manage quotations, manage availability and trade services, complete KYC verification, and track wallet payouts.
- **Real-Time Communication:** Socket.IO instant messaging (text, audio notes, attachments) and LiveKit audio/video calls, plus push & in-app notifications.
- **AI Assistant:** Built-in AI chat assistant (Gemini / Groq) for quotation comparison, request lookup, and platform guidance.
- **Subscriptions & Plans:** Tiered customer & provider membership plans with Razorpay checkout and automated invoices.
- **Admin Dashboard:** Analytics, user/provider management, KYC dossier review, category & service catalog management, support tickets, and account reactivation appeals.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, React Router, PWA (`vite-plugin-pwa`)
- **Backend:** Node.js, Express 5, TypeScript, Socket.IO, Zod
- **Database & Cache:** PostgreSQL, Prisma ORM, Upstash Redis
- **Storage, Payments & Comms:** AWS S3, Razorpay, LiveKit, Web Push
- **Deployment & Monitoring:** Vercel (Frontend), AWS EC2 + Nginx + PM2 + Certbot (Backend), Grafana Cloud + Alloy (Metrics & Logs)

---

## Project Structure

```text
briosolve-platform/
├── frontend/          # React + Vite + TypeScript SPA & PWA
└── backend/           # Modular Clean-Architecture Express + Socket.IO API
```

---

## Local Development

### 1. Backend
```bash
cd backend
npm install
# Configure .env (DATABASE_URL, REDIS_URL, AWS S3, JWT, Razorpay, etc.)
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
# Configure .env (VITE_API_URL, etc.)
npm run dev
```

### Lint & Typecheck
```bash
# Backend
cd backend && npm run typecheck && npm run lint

# Frontend
cd frontend && npx tsc -b --noEmit && npm run lint
```


---

## Docker & Docker Hub

### Docker Hub Images

- **Backend**: `fahadmb/project-backend:1.0` — https://hub.docker.com/r/fahadmb/project-backend
- **Frontend**: `fahadmb/project-frontend:1.0` — https://hub.docker.com/r/fahadmb/project-frontend

```bash
docker pull fahadmb/project-backend:1.0
docker pull fahadmb/project-frontend:1.0
```

### Architecture Summary

- **Frontend**: React + Vite served by Nginx on port `5173` (container port `80`)
- **Backend**: Node.js + Express + TypeScript on port `5000` (runs compiled `dist/server.js` via `tsx`)
- **Database**: PostgreSQL 16 (container name `briosolve-db`) with persistent Docker volume `briosolve-pg-data`
- **Cache / Queue**: Redis 7 (container name `briosolve-redis`)
- **Networking**: All services run on the Docker Compose network created by the root `compose.yaml`

### Running Locally with Docker Compose

**Prerequisites:** Docker Desktop running, and `backend/.env` present (copy from `.env.example` if needed).

```bash
docker compose up -d
docker compose ps
```

- **Frontend URL**: http://localhost:5173
- **Backend API URL**: http://localhost:5000/api/category *(public test endpoint)*

### Database Initialization

The backend image contains the Prisma 8 contract and migrations. If running against a fresh PostgreSQL volume, initialize the schema with:

```bash
docker exec briosolve-backend npx prisma db init
```

### Useful Docker Commands

| Command | Description |
| :--- | :--- |
| `docker compose up -d` | Start the full stack in detached mode |
| `docker compose down` | Stop and remove containers & network (keeps external volume) |
| `docker compose logs -f briosolve-backend` | Follow backend container logs |
| `docker compose ps` | Check status of running containers |
