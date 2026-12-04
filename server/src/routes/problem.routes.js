const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const {
  getProblems,
  createProblem,
  getProblemById,
  updateProblem,
  deleteProblem,
  fetchProblemMetadata,
  getStarterSheets,
  importStarterSheet,
} = require('../controllers/problem.controller');
const attemptRoutes = require('./attempt.routes');
const { metadataLimiter, importLimiter, writeLimiter } = require('../middleware/rateLimiter');

// All problem routes require authentication
router.use(requireAuth);

// Curated Starter Sheets endpoints (MUST be declared before /:id)
router.get('/sheets', getStarterSheets);
router.post('/import-sheet', importLimiter, importStarterSheet);

// Metadata extraction endpoint (MUST be declared before /:id)
router.post('/fetch-metadata', metadataLimiter, fetchProblemMetadata);

router.route('/')
  .get(getProblems)
  .post(writeLimiter, createProblem);

router.route('/:id')
  .get(getProblemById)
  .put(writeLimiter, updateProblem)
  .delete(writeLimiter, deleteProblem);

// Nested routes: /api/problems/:id/attempts
router.use('/:id/attempts', attemptRoutes);

module.exports = router;
