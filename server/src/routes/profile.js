const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { getProfile, getHistory } = require('../controllers/profileController');

router.get('/me', auth, getProfile);
router.get('/history', auth, getHistory);

module.exports = router;
