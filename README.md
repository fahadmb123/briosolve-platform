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
