const express = require('express');
const { requireAuth } = require('../middlewares/auth.middleware');
const { updateMe, changeMePassword } = require('../controllers/user.controller');

const router = express.Router();

router.patch('/me', requireAuth, updateMe);
router.patch('/me/password', requireAuth, changeMePassword);

module.exports = router;
