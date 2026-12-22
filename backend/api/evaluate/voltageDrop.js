/**
 * api/evaluate/voltageDrop.js
 * -----------------------------
 * Translates an HTTP request into a call to logic/voltageDrop.js and the
 * result back into an HTTP response. No math lives here.
 */

const express = require("express");
const router = express.Router();

const { calculateVoltageDrop } = require("../../logic/voltageDrop");

// POST /api/evaluate/voltage-drop
router.post("/", (req, res) => {
  try {
    const { currentAmps, lengthFt, awgSize, nominalVoltage } = req.body;
    const result = calculateVoltageDrop({ currentAmps, lengthFt, awgSize, nominalVoltage });

    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
