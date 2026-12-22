/**
 * lib/coachLimits.js
 * --------------------
 * Spending guards for /api/coach, the only route that costs money.
 *
 *   perVisitorLimit - stops one visitor from hammering the button
 *   dailyLimit      - caps the total for everyone, so the bill has a ceiling
 *
 * Counts live in memory: they reset when the server restarts, and each server
 * instance keeps its own. Also set a monthly spend limit in the Claude Console.
 */
const { rateLimit } = require("express-rate-limit");

function limitFromEnv(name, fallback) {
  const value = Number.parseInt(process.env[name], 10);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function send429(message) {
  return (req, res) => res.status(429).json({ success: false, error: message });
}

const shared = { standardHeaders: "draft-7", legacyHeaders: false };

const perVisitorLimit = rateLimit({
  ...shared,
  windowMs: 15 * 60 * 1000,
  limit: limitFromEnv("COACH_VISITOR_LIMIT", 10),
  handler: send429("You've asked for a lot of explanations. Please wait a few minutes and try again."),
});

const dailyLimit = rateLimit({
  ...shared,
  windowMs: 24 * 60 * 60 * 1000,
  limit: limitFromEnv("COACH_DAILY_LIMIT", 200),
  keyGenerator: () => "everyone",
  handler: send429("The AI mentor has reached its limit for today. The calculations and math steps still work."),
});

module.exports = { perVisitorLimit, dailyLimit };
