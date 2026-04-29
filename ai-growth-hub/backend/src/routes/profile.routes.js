const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profile.controller');
const authMiddleware = require('../middleware/auth.middleware');

// All profile routes are protected
router.use(authMiddleware);

// GET  /api/profile
router.get('/', getProfile);

// PUT  /api/profile
router.put('/', updateProfile);

module.exports = router;
