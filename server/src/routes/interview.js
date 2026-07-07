const express = require('express');
const router = express.Router();
const { startInterview, getSession, submitAnswer, completeSession, getInterviewHistory } = require('../controllers/interviewController');
const { auth } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

router.post('/start', auth, validate(schemas.startInterview), startInterview);
router.get('/history', auth, getInterviewHistory);
router.get('/:sessionId', auth, getSession);
router.post('/:sessionId/answer', auth, validate(schemas.submitAnswer), submitAnswer);
router.post('/:sessionId/complete', auth, completeSession);

module.exports = router;
