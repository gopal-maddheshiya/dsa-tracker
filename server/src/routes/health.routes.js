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

module.exports = router;
