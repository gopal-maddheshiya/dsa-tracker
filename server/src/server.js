const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// 1. Explicitly load environment variables from server/.env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Server startup lifecycle:
 * 1. Start Express HTTP server on PORT immediately so Vite proxy /api never gets ECONNREFUSED.
 * 2. Connect to MongoDB Atlas.
 * 3. If MongoDB is temporarily unreachable (e.g. WiFi reconnect), retry in background instead of crashing.
 */
async function startServer() {
  // Start HTTP server immediately to prevent ECONNREFUSED on local proxies
  const server = app.listen(PORT, HOST, () => {
    console.log(`🚀 [Server]: DSA Tracker API running on http://${HOST}:${PORT}`);
    console.log(`🩺 [Server]: Health check available at http://${HOST}:${PORT}/api/health`);
  });

  let retryInterval = null;
  let isRetryingDb = false;

  // Connect to database
  try {
    await connectDB();
  } catch (error) {
    console.error(`⚠️ [Database Warning]: Initial connection failed (${error.message}). Auto-retrying in background...`);
    retryInterval = setInterval(async () => {
      if (mongoose.connection.readyState === 1) {
        clearInterval(retryInterval);
        retryInterval = null;
        return;
      }
      if (isRetryingDb) return;
      isRetryingDb = true;
      try {
        await connectDB();
        console.log('✅ [Database]: Reconnected to MongoDB successfully!');
        clearInterval(retryInterval);
        retryInterval = null;
      } catch (err) {
        console.log(`⏳ [Database]: Still waiting for MongoDB connection (${err.message})...`);
      } finally {
        isRetryingDb = false;
      }
    }, 4000);
  }

  // Graceful termination handlers
  const gracefulShutdown = async (signal) => {
    console.log(`${signal} signal received. Closing server gracefully...`);
    if (retryInterval) {
      clearInterval(retryInterval);
      retryInterval = null;
    }
    server.close(async () => {
      await disconnectDB();
      console.log('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Safety listeners for unexpected asynchronous runtime errors
  process.on('unhandledRejection', (reason) => {
    console.error('⚠️ [Server Error]: Unhandled Promise Rejection:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('💥 [Server Error]: Uncaught Exception:', err);
    gracefulShutdown('UNCAUGHT_EXCEPTION').catch(() => process.exit(1));
  });

  return server;
}

// Execute server start
startServer();

module.exports = { startServer };
