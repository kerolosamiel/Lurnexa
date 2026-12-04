const express = require('express');
const { getPreviews, createPreview } = require('../controllers/email.controller');

const router = express.Router();

router.get('/preview', getPreviews);
router.post('/preview', createPreview);

module.exports = router;
