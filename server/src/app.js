import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST_DIR = path.resolve(__dirname, '../..', 'client/dist');

import { env } from './config/env.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { getCode0ModuleStatus, loadCode0Module } from './utils/code0Bridge.js';
import { sendSuccess } from './utils/response.js';
import {
  activityRoutes,
  notificationRoutes,
  ticketSubRoutes,
} from './routes/communicationRoutes.js';
import { analyticsRoutes, reportRoutes, userRoutes } from './routes/adminRoutes.js';

function createDynamicCode0Router(relativePath, activityLabel) {
  return async (req, res, next) => {
    try {
      const mod = await loadCode0Module(relativePath, activityLabel);
      const router = mod.default || mod.router;
      return router(req, res, next);
    } catch (err) {
      return next(err);
    }
  };
}

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              connectSrc: ["'self'"],
            },
          }
        : false,
    })
  );
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );

  if (!env.isTest) {
    app.use(morgan('dev'));
  }

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: env.isTest ? 5000 : 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  // System health endpoint
  app.get('/api/health', (_req, res) => {
    const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    return sendSuccess(res, {
      message: 'SupportDesk API is running',
      data: {
        status: 'ok',
        database: dbState,
        code0Modules: getCode0ModuleStatus(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Code0 Activity 2: Authentication routes (fails closed with 503 until implemented in Code0)
  app.use(
    '/api/auth',
    createDynamicCode0Router('routes/authRoutes.js', 'Code0 Activity 2 — Authentication & RBAC')
  );

  // Antigravity sub-routes on /api/tickets/:id/(comments|activity|rating)
  app.use('/api/tickets', ticketSubRoutes);

  // Code0 Activity 3: Core Ticket CRUD routes (fails closed with 503 until implemented in Code0)
  app.use(
    '/api/tickets',
    createDynamicCode0Router('routes/ticketRoutes.js', 'Code0 Activity 3 — Ticket Management APIs')
  );

  // Antigravity non-reserved modules
  app.use('/api/activity', activityRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportRoutes);

  // Serve built React SPA from the same origin in production (guarantees SameSite=Lax auth/CSRF cookies work cleanly)
  const shouldServeClient =
    (env.isProduction || process.env.SERVE_CLIENT === 'true') && fs.existsSync(CLIENT_DIST_DIR);
  if (shouldServeClient) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
