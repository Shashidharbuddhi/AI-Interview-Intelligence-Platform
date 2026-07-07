const express = require('express');
const router = express.Router();
const multer = require('multer');
const { uploadResume, matchJobDescription, getResumeHistory, getResumeById, getSkillGap } = require('../controllers/resumeController');
const { auth } = require('../middleware/auth');
const { validateOptionalResumeUpload } = require('../middleware/validate');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== 'application/pdf') {
            return cb(new Error('Only PDF resumes are supported for file upload.'));
        }
        cb(null, true);
    }
});

router.post('/upload', auth, upload.single('resumeFile'), validateOptionalResumeUpload, uploadResume);
router.post('/match', auth, upload.fields([{ name: 'resumeFile', maxCount: 1 }, { name: 'jobDescriptionFile', maxCount: 1 }]), matchJobDescription);
router.get('/history', auth, getResumeHistory);
router.get('/:id', auth, getResumeById);
router.get('/:id/skill-gap', auth, getSkillGap);

module.exports = router;
