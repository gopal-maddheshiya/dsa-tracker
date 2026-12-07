const express = require('express');
const router = express.Router({ mergeParams: true });
const { writeLimiter } = require('../middleware/rateLimiter');
const {
  createAttempt,
  getAttempts,
  updateAttempt,
  deleteAttempt,
} = require('../controllers/attempt.controller');

// Parent problem.routes.js already enforces requireAuth on /:id/attempts
router.route('/')
  .post(writeLimiter, createAttempt)
  .get(getAttempts);

router.route('/:attemptId')
  .put(writeLimiter, updateAttempt)
  .delete(writeLimiter, deleteAttempt);

module.exports = router;
