const express = require('express');
const { prisma } = require('../config/prisma');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        database: 'connected',
      },
      message: 'Service and database are healthy',
      errors: null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
