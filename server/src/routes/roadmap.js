const express = require('express');
const { generateRoadmap, getActiveRoadmap, updateModuleStatus } = require('../controllers/roadmapController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // All roadmap routes require authentication

router.post('/generate', generateRoadmap);
router.get('/active', getActiveRoadmap);
router.patch('/:roadmapId/modules/:moduleId', updateModuleStatus);

module.exports = router;
