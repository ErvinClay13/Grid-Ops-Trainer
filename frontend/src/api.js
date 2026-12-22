/**
 * api.js
 * -------
 * Small wrapper around fetch() for talking to our backend. Every scenario
 * component uses these two functions instead of writing fetch() calls
 * directly — keeps the URL-building and error handling in one place.
 */

import { BACKEND_URL } from "./config";

// The backend names fields the way the code does. Show the labels instead.
const FIELD_LABELS = {
  ratedCapacityKVA: "Rated capacity",
  connectedLoadsKW: "Existing connected loads",
  diversityFactor: "Diversity factor",
  newLoadKW: "Proposed new load",
  currentAmps: "Current",
  lengthFt: "One-way length",
  nominalVoltage: "Nominal voltage",
  circuitCapacityKW: "Circuit capacity",
  circuitMinDaytimeLoadKW: "Min daytime load",
  solarCapacityKW: "Proposed solar capacity",
  customersAffected: "Customers affected",
  estimatedRepairTimeHours: "Estimated repair time",
};

function readableError(message) {
  return message
    .replace(/"(\w+)"/g, (match, name) => FIELD_LABELS[name] ?? match)
    .replace(/Site at index (\d+) needs a non-empty "name" string/, (_, i) => `Site ${Number(i) + 1} needs a name`)
    .replace(/must be a number >= 0/, "must be zero or more")
    .replace(/must be a number > 0/, "must be more than zero")
    .replace(/must be a non-empty array of numbers >= 0/, "must be zero or more")
    .replace(/between 0 \(exclusive\) and 1 \(inclusive\)/, "above 0 and up to 1")
    .replace(/ > 0\./, " above zero.");
}

async function postJson(path, body) {
  let response;
  try {
    response = await fetch(`${BACKEND_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  try {
    return await response.json();
  } catch {
    throw new Error("The server had a problem. Please try again in a moment.");
  }
}

/** Resolves once the backend answers. Also wakes it if the host put it to sleep. */
export async function wakeServer() {
  const response = await fetch(`${BACKEND_URL}/api/health`);
  if (!response.ok) throw new Error("Server not ready");
}

/**
 * Submits scenario input to the matching /api/evaluate/<endpoint> route
 * and returns the computed result.
 *
 * @param {string} endpoint - e.g. "restoration", "load-check", "voltage-drop", "der-impact"
 * @param {object} payload - the scenario's input data
 * @returns {Promise<object>} the computed result object
 */
export async function evaluateScenario(endpoint, payload) {
  const data = await postJson(`/api/evaluate/${endpoint}`, payload);

  if (!data.success) {
    throw new Error(readableError(data.error || "The server couldn't evaluate this scenario."));
  }

  return data.result;
}

/**
 * Sends a computed result to /api/coach and returns Claude's coaching
 * explanation as plain text.
 *
 * @param {string} scenarioType - "restoration" | "loadCheck" | "voltageDrop" | "derImpact" | "switchingTagging"
 * @param {object} result - the object returned by evaluateScenario()
 * @param {string} [traineeReasoning] - optional, what the trainee guessed first
 * @returns {Promise<string>} Claude's feedback text
 */
export async function getCoaching(scenarioType, result, traineeReasoning) {
  const data = await postJson("/api/coach", { scenarioType, result, traineeReasoning });

  if (!data.success) {
    throw new Error(data.error || "Couldn't get coaching feedback.");
  }

  return data.feedback;
}
