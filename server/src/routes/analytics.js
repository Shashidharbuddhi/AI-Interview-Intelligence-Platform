const express = require('express');
const router = express.Router();
const { getDashboard, getTrends, getSkillPerformance } = require('../controllers/analyticsController');
const { auth } = require('../middleware/auth');

router.get('/dashboard', auth, getDashboard);
router.get('/trends', auth, getTrends);
router.get('/skills', auth, getSkillPerformance);

module.exports = router;
