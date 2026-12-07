const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

/**
 * @route   GET /api/health
 * @desc    API health check status
 * @access  Public
 */
router.get('/', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    message: 'DSA Tracker API is running',
    dbConnected: dbReady,
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV !== 'production' && {
      env: process.env.NODE_ENV || 'development',
    }),
  });
});

/**
 * @route   GET /api/health/ready
 * @desc    Database readiness probe (returns 503 when disconnected)
 * @access  Public
 */
router.get('/ready', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    dbConnected: dbReady,
    message: dbReady ? 'Database connected and ready' : 'Database connection unavailable',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
