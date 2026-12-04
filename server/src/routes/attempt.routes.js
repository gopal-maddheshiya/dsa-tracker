const express = require('express');
const router = express.Router({ mergeParams: true });
const { requireAuth } = require('../middleware/auth.middleware');
const { writeLimiter } = require('../middleware/rateLimiter');
const {
  createAttempt,
  getAttempts,
  updateAttempt,
  deleteAttempt,
} = require('../controllers/attempt.controller');

// All attempt routes require authentication
router.use(requireAuth);

router.route('/')
  .post(writeLimiter, createAttempt)
  .get(getAttempts);

router.route('/:attemptId')
  .put(writeLimiter, updateAttempt)
  .delete(writeLimiter, deleteAttempt);

module.exports = router;
