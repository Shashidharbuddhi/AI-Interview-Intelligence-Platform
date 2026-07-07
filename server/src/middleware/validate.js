const Joi = require('joi');

const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
        if (error) {
            const messages = error.details.map(d => d.message);
            return res.status(400).json({ success: false, message: 'Validation Error', errors: messages });
        }
        next();
    };
};

const validateOptionalResumeUpload = (req, res, next) => {
    const hasFile = !!req.file;
    const hasText = typeof req.body.resumeText === 'string' && req.body.resumeText.trim().length > 0;
    const targetRole = typeof req.body.targetRole === 'string' ? req.body.targetRole.trim() : '';

    if (!targetRole) {
        return res.status(400).json({ success: false, message: 'targetRole is required' });
    }

    if (!hasFile && !hasText) {
        return res.status(400).json({ success: false, message: 'Provide resume text or upload a PDF' });
    }

    if (hasText && req.body.resumeText.trim().length < 50) {
        return res.status(400).json({ success: false, message: 'Resume text must be at least 50 characters' });
    }

    next();
};

const schemas = {
    register: Joi.object({
        name: Joi.string().trim().min(2).max(100).required(),
        email: Joi.string().email().lowercase().trim().required(),
        password: Joi.string().min(6).max(128).required(),
        targetRole: Joi.string().trim().max(200).optional()
    }),

    login: Joi.object({
        email: Joi.string().email().lowercase().trim().required(),
        password: Joi.string().required()
    }),
    refreshToken: Joi.object({
        refreshToken: Joi.string().required()
    }),

    resumeUpload: Joi.object({
        resumeText: Joi.string().min(50).max(50000).required()
            .messages({ 'string.min': 'Resume text must be at least 50 characters' }),
        targetRole: Joi.string().trim().max(200).required(),
        fileName: Joi.string().trim().max(255).optional()
    }),

    startInterview: Joi.object({
        targetRole: Joi.string().trim().max(200).required(),
        resumeId: Joi.string().optional(),
        targetCompany: Joi.string().trim().max(200).optional(),
        difficulty: Joi.string().valid('easy', 'medium', 'hard').optional(),
        questionCount: Joi.number().integer().min(3).max(20).optional()
    }),

    submitAnswer: Joi.object({
        answer: Joi.string().min(10).max(10000).required()
            .messages({ 'string.min': 'Answer must be at least 10 characters' }),
        questionIndex: Joi.number().integer().min(0).required()
    })
};

module.exports = { validate, validateOptionalResumeUpload, schemas };
