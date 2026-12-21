# SupportDesk — Deployment Guide

SupportDesk is configured for **same-origin production deployment** out of the box: when `NODE_ENV=production` (or `SERVE_CLIENT=true`) and `client/dist` is built, Express serves both the REST API (`/api/*`) and the compiled React SPA from the same host. This keeps HTTP-only `SameSite=Lax` JWT cookies and CSRF double-submit cookies working reliably across all modern browsers without cross-site cookie issues.

---

## Option 1: One-Click Render Blueprint + MongoDB Atlas (Recommended Free Tier)

1. **Create a Free MongoDB Atlas Cluster**:
   - Create an `M0` free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Create a database user and copy the connection string (`mongodb+srv://<user>:<password>@<cluster>/supportdesk?retryWrites=true&w=majority`).
   - Allow Render egress IPs (or `0.0.0.0/0` for demo assessment clusters) under **Network Access**.
2. **Deploy via [render.yaml](../render.yaml)**:
   - In the [Render Dashboard](https://dashboard.render.com/), choose **New -> Blueprint** and select `https://github.com/thoratsanket45/SupportDesk`.
   - Render reads `render.yaml`, installs dependencies, builds `client/dist`, and starts `server/src/server.js`.
   - Set the two synced secrets prompted by Render:
     - `MONGODB_URI`: your MongoDB Atlas connection string
     - `CLIENT_ORIGIN`: your assigned Render URL (e.g., `https://supportdesk-xxxx.onrender.com`)
   - `JWT_SECRET` is auto-generated securely by Render (`generateValue: true`).
3. **Verify Health**:
   - Open `https://<your-render-domain>/api/health` and confirm `status: "ok"`, `database: "connected"`, and all `code0Modules` flags `true`.
4. **Provision Initial Admin**:
   - Run the seed script locally against your staging cluster (never with `NODE_ENV=production`) or create an initial administrator via MongoDB shell / controlled provisioning script.

---

## Option 2: Docker Compose (Self-Hosted / VPS)

```bash
# Set a strong 32+ character JWT_SECRET in your shell or root .env
export JWT_SECRET="replace-with-a-random-64-character-secret-string"
export CLIENT_ORIGIN="http://localhost:5000"

docker compose up --build -d
```

Open `http://localhost:5000` (API health: `http://localhost:5000/api/health`).

---

## Option 3: Split Frontend (Vercel) + Backend (Render)

If you host `client/` separately on Vercel (using [client/vercel.json](../client/vercel.json)):
- Add an `/api/:path*` proxy rewrite in `client/vercel.json` forwarding to `https://<your-render-api>/api/:path*` so auth/CSRF cookies remain same-origin on your Vercel domain.
- Set `VITE_API_BASE_URL=/api` and `VITE_USE_DEMO_FIXTURES=false` in Vercel environment variables.

---

## Production Security Checklist
- [ ] HTTPS enabled (`Secure` cookies require HTTPS in production).
- [ ] `CLIENT_ORIGIN` set to the exact frontend origin (never `*` with credentials).
- [ ] Strong unique `JWT_SECRET` (minimum 32 bytes) configured via environment variables.
- [ ] MongoDB authentication enabled and credentials stored only in host environment variables.
- [ ] Development seed script never executed with `NODE_ENV=production`.
- [ ] No `.env` files or credentials committed to Git.
