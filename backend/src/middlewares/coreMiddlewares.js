const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const pinoHttp = require('pino-http');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

function applyCoreMiddlewares(app) {
  app.use(helmet());

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );

  app.use(compression());

  app.use(pinoHttp());

  app.use(express.json({ limit: '1mb' }));

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'Not found',
  });
}

module.exports = {
  applyCoreMiddlewares,
  notFoundHandler,
};
