# Subscription Tracker API

[![CI](https://github.com/Russi-808/subscription-tracker-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Russi-808/subscription-tracker-api/actions/workflows/ci.yml)
[![Frontend Demo](https://img.shields.io/badge/Frontend_Demo-React_19-61DAFB?style=flat&logo=react&logoColor=black)](https://russi-808.github.io/subscription-tracker-web/)

A SaaS backend REST API built with NestJS, TypeScript, PostgreSQL, and Prisma for tracking recurring subscriptions, managing user billing plans, processing Stripe payments, calculating multi-currency analytics, and scheduling renewal reminders.

## Tech Stack

• **Framework:** NestJS 12 (Node.js, TypeScript)
• **Database & ORM:** PostgreSQL 16, Prisma 8 (`@prisma/orm-postgres`)
• **Payments & Billing:** Stripe SDK (`stripe` Checkout Sessions & Idempotent Webhooks)
• **Authentication & Security:** JWT (`@nestjs/jwt`, `passport-jwt`), bcrypt, `@nestjs/throttler`
• **Caching & Queues:** Redis 7 (`ioredis`), BullMQ (`@nestjs/bullmq`)
• **Telegram Integration:** `grammy` (long-polling bot with JWT deep-linking)
• **Validation & Error Handling:** `class-validator`, `class-transformer`, Global Exception Filter
• **Background Jobs:** `@nestjs/schedule` (Cron)
• **API Documentation:** Swagger / OpenAPI (`@nestjs/swagger`)
• **Testing:** Jest

## Key Features

• JWT Authentication & User Profiles: Registration, login, and profile management (`baseCurrency`, `FREE` / `PRO` subscription plans). Plan upgrades are strictly restricted to verified Stripe webhooks (`PATCH /users/me` only allows updating user preferences).
• Subscription Management (CRUD): Full lifecycle management of user subscriptions strictly scoped to the authenticated user.
• **Stripe SaaS Billing & Idempotent Webhooks:**

- Creates Stripe Checkout sessions (`POST /billing/checkout`) to upgrade users from `FREE` to `PRO`.
- Verifies cryptographic `stripe-signature` headers using raw request buffers (`rawBody: true`).
- Guarantees idempotent webhook processing (`POST /billing/webhook`) by persisting unique `PaymentEvent` records to prevent duplicate processing on Stripe retries.
- Enqueues instant Telegram confirmation messages via BullMQ upon `PRO` plan activation.
  • Plan-Based Access Control: Custom SubscriptionLimitGuard enforcing a 3-active-subscription limit for FREE users while granting unlimited access to PRO users.
  • Multi-Currency Analytics: Converts active MONTHLY and YEARLY subscriptions into the user's baseCurrency.
  • Automated Renewal Reminders: Daily Cron job enqueueing upcoming nextBillingDate renewals into Redis (BullMQ) for asynchronous Telegram delivery.
  • Unified Error Format: Global exception filter normalizing HTTP validation errors and PostgreSQL/Prisma constraint errors into consistent JSON responses.
  • Interactive API Docs: Built-in Swagger UI with Bearer JWT authorization.
  • Caching & Queues: Redis (ioredis) for 24h exchange rate caching (Cache-Aside) and BullMQ (@nestjs/bullmq) for asynchronous notification jobs.
  • Telegram Bot Integration: Built with grammy using one-click JWT deep-links (/start <token>) and exponential backoff retries on delivery failures.
  • Rate Limiting: Brute-force protection on /auth/* endpoints via @nestjs/throttler (5 requests per minute per IP).
  • CI/CD: Automated build, Prisma contract generation, and Jest test checks via GitHub Actions.

## Architecture Overview

```text
src/
├── auth/            # JWT strategy, guards, registration & login with rate limiting
├── users/           # User profile retrieval and baseCurrency settings
├── billing/         # Stripe Checkout sessions & idempotent webhook processing
├── subscriptions/   # Subscription CRUD, analytics summary, plan limit guard
├── currency/        # External FX API integration & 24h Redis Cache-Aside
├── notifications/   # Daily @Cron producer, BullMQ worker & Telegram bot (grammy)
├── redis/           # Global Redis client module (ioredis) with TTL support
├── common/filters/  # Global exception filter (HTTP & DB error mapping)
└── prisma/          # Prisma 8 contract schema & database client
```

## Quick Start with Docker (Recommended)

Run the entire stack (API, PostgreSQL 16, and Redis) with a single command — no local Node.js or database setup required:

```bash
git clone https://github.com/Russi-808/subscription-tracker-api
cd subscription-tracker-api
docker compose up -d --build
```

Once running, the interactive Swagger UI is available at `http://localhost:3000/api`.

## Getting Started

### 1. Prerequisites

• Node.js (v22+ recommended)
• PostgreSQL 16 (running locally or via Docker)
• Redis 7

### 2. Installation

```bash
git clone https://github.com/Russi-808/subscription-tracker-api
cd subscription-tracker-api
npm install
```

### 3. Environment Variables

Create a `.env` file in the root directory based on `.env.example`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/subscription_tracker?schema=public"
JWT_SECRET="your_super_secret_jwt_key"
REDIS_URL="redis://localhost:6379"
TELEGRAM_BOT_TOKEN="your_bot_token"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRO_PRICE_ID="price_..."
FRONTEND_URL="http://localhost:5173"
PORT=3000
```

### 4. Database Setup

Emit the Prisma 8 contract and push the schema to PostgreSQL:

```bash
npm run contract:emit
npx prisma db update
```

### 5. Running the Application

```bash
# Development mode (watch)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

To test Stripe webhooks locally, forward events to the API using Stripe CLI:

```bash
stripe listen --events checkout.session.completed --forward-to localhost:3000/billing/webhook
```

## Frontend Client (Demo UI)

A React 19 + TypeScript web client is available to visually test authentication, multi-currency analytics, `FREE` / `PRO` plan limits, and Stripe Checkout upgrades:

• **Live Demo (GitHub Pages):** [russi-808.github.io/subscription-tracker-web](https://russi-808.github.io/subscription-tracker-web/)
• **Source Repository:** [Russi-808/subscription-tracker-web](https://github.com/Russi-808/subscription-tracker-web)
• **Quick Start:**

```bash
git clone https://github.com/Russi-808/subscription-tracker-web
cd subscription-tracker-web
npm install
npm run dev
```

## API Documentation (Swagger)

Once the server is running, open the interactive Swagger UI in your browser:

```text
http://localhost:3000/api
1. Register a new account via POST /auth/register and log in via POST /auth/login.
2. Copy the returned access_token.
3. Click the Authorize button at the top right of Swagger UI, paste the token, and test protected endpoints (/users/me, /subscriptions, /subscriptions/summary).
```

## Running Tests

Unit tests (Jest) cover critical monetization and calculation paths, including Stripe webhook signature verification, idempotent event processing, BullMQ notification dispatching, and multi-currency analytics:

```bash
npm test
```

## Main API Endpoints

| Method   | Endpoint                       | Auth       | Description                                            |
| :------- | :----------------------------- | :--------- | :----------------------------------------------------- |
| `POST`   | `/auth/register`               | Public     | Register a new user                                    |
| `POST`   | `/auth/login`                  | Public     | Authenticate and receive JWT                           |
| `GET`    | `/users/me`                    | JWT        | Get current user profile                               |
| `PATCH`  | `/users/me`                    | JWT        | Update user `baseCurrency` preference                  |
| `POST`   | `/billing/checkout`            | JWT        | Create a Stripe Checkout session to upgrade to `PRO`   |
| `POST`   | `/billing/webhook`             | Stripe Sig | Handle idempotent Stripe payment webhooks              |
| `GET`    | `/subscriptions`               | JWT        | List all subscriptions for the user                    |
| `POST`   | `/subscriptions`               | JWT        | Create a subscription (enforces `FREE` plan limit)     |
| `GET`    | `/subscriptions/summary`       | JWT        | Get normalized monthly/yearly totals in `baseCurrency` |
| `PATCH`  | `/subscriptions/:id`           | JWT        | Update subscription details or `isActive` status       |
| `DELETE` | `/subscriptions/:id`           | JWT        | Delete a subscription                                  |
| `GET`    | `/notifications/telegram-link` | JWT        | Generate one-click JWT deep-link to connect Telegram   |
| `POST`   | `/notifications/trigger-check` | JWT        | Manually trigger renewal check and queue notifications |
