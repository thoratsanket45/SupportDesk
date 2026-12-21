# SupportDesk — Deployment Guide

## Prerequisites
- Node.js 18+ (tested on Node 24)
- MongoDB 6+ (local instance or MongoDB Atlas cluster)
- Reverse proxy with HTTPS (Nginx, Caddy, Render, Railway, or cloud load balancer)

## Environment Configuration

### Backend (`server/.env`)
- `NODE_ENV=production`
- `PORT=5000`
- `CLIENT_ORIGIN=https://your-frontend-domain.com`
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/supportdesk`
- `JWT_SECRET=<cryptographically-strong-64-char-secret>`
- `JWT_EXPIRES_IN=7d`
- `COOKIE_NAME=supportdesk_token`
- `CSRF_COOKIE_NAME=supportdesk_csrf`

### Frontend (`client/.env.production`)
- `VITE_API_BASE_URL=https://your-api-domain.com/api`
- `VITE_USE_DEMO_FIXTURES=false` (demo fixtures are also automatically blocked when `import.meta.env.PROD` is true)

## Build & Start Commands

```bash
# Install all workspace dependencies
npm install

# Build production frontend bundle (outputs to client/dist)
npm run build

# Start Express API server
npm start --workspace=server
```

## Production Security Checklist
- [ ] HTTPS enabled (`Secure` cookies require HTTPS in production).
- [ ] `CLIENT_ORIGIN` set to the exact frontend origin (no wildcard `*` with credentials).
- [ ] Strong unique `JWT_SECRET` configured via environment variables.
- [ ] MongoDB network access restricted and authentication enabled.
- [ ] Development seed script never executed against production (`NODE_ENV=production` is blocked).
- [ ] No `.env` files or secrets committed to Git.
