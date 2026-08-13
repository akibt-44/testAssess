/*
 * Dev-only auth bootstrap — issues a short-lived JWT for a synthetic user so
 * the frontend has something to authenticate with without a real login
 * flow. Only mounted when env.enableDevAuth is true (see server.js); never
 * wire this into a real deployment.
 */
const express = require('express');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const router = express.Router();

router.post('/token', (req, res) => {
  const token = jwt.sign(
    { sub: 'dev-local-user', role: 'claims-reviewer' },
    env.jwtSecret,
    { expiresIn: '12h' }
  );
  res.json({ token, expiresIn: '12h', note: 'Development-only token — not a real login.' });
});

module.exports = router;
