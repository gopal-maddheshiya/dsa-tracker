const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const problemRoutes = require('./routes/problem.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { sanitizeInput } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();

// Trust first reverse proxy hop (e.g. Render/Vercel) so rate-limiter sees real client IP
app.set('trust proxy', 1);

// Disable Express fingerprinting
app.disable('x-powered-by');

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  if (
    process.env.NODE_ENV === 'production' ||
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https'
  ) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Production-ready CORS Configuration
const defaultOrigins = [
  'http://localhost:5173',
  'https://dsa-tracker-gopal.vercel.app',
  'https://dsa-tracker-xi-weld.vercel.app',
];

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server, test suites)
      if (!origin) return callback(null, true);

      // Check explicitly configured origins or localhost/LAN in non-production
      const isAllowed =
        allowedOrigins.includes(origin) ||
        (process.env.NODE_ENV !== 'production' &&
          (origin.startsWith('http://localhost:') ||
            origin.startsWith('http://127.0.0.1:') ||
            origin.startsWith('http://192.168.') ||
            origin.startsWith('http://10.') ||
            /^http:\/\/172\.(1[6-9]|2\d|3[01])\./.test(origin)));

      if (isAllowed) {
        return callback(null, true);
      }
      const corsErr = new Error(`CORS policy does not allow access from origin: ${origin}`);
      corsErr.statusCode = 403;
      return callback(corsErr, false);
    },
    credentials: true,
  })
);

// Global JSON Middleware with 100kb body size boundary
app.use(express.json({ limit: '100kb' }));

// Strip NoSQL operator keys ($) and prototype pollution vectors across body/query/params
app.use(sanitizeInput);

// Baseline API Rate Limiter
app.use('/api', apiLimiter);

// Base Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'DSA / Interview Prep Tracker API',
    version: '1.0.0',
    documentation: '/api/health',
  });
});

// Database Readiness Guard for data routes outside test execution
const requireDbReady = (req, res, next) => {
  if (process.env.NODE_ENV !== 'test' && mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Server is waking up and connecting to database. Please retry in a moment.',
    });
  }
  return next();
};

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', requireDbReady, authRoutes);
app.use('/api/problems', requireDbReady, problemRoutes);
app.use('/api/analytics', requireDbReady, analyticsRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
