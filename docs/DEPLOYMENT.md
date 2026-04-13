# CareFrame Deployment Guide

## Prerequisites

- Node.js 20+
- PostgreSQL 16+ (local, Docker, or cloud-hosted)
- npm

## Quick Start (Development)

```bash
# Clone and install
git clone <repo-url>
cd cocm_registry
npm install

# Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL and AUTH_SECRET

# Set up database
npx prisma db push
npx prisma generate

# Seed with test data
npx tsx prisma/seed.ts

# Start dev server
npm run dev
```

Login: `sarah.bhcm@clinic.org` / `careframe123`

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | NextAuth secret (`openssl rand -base64 32`) |
| `AUTH_URL` | Yes | Application URL (e.g., `http://localhost:3000`) |
| `NODE_ENV` | No | `development` or `production` |

## Docker Deployment

```bash
# Start PostgreSQL
docker compose up -d db

# Build and start app
docker compose up -d
```

## Production Checklist

- [ ] Set strong `AUTH_SECRET` (never use the dev default)
- [ ] Use managed PostgreSQL with SSL
- [ ] Enable HTTPS (reverse proxy or cloud load balancer)
- [ ] Set `NODE_ENV=production`
- [ ] Configure backup schedule for PostgreSQL
- [ ] Review session timeout (default: 15 min per HIPAA)
