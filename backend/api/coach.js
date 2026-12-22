/**
 * api/coach.js
 * -------------
 * THE IDEA:
 * After a trainee submits an answer to a scenario and we've already computed
 * the correct result (using the pure math in logic/), this route sends that
 * result to Claude and asks for a short, mentor-style explanation of WHY the
 * answer is what it is — the kind of context a senior engineer would give a
 * new hire on the job, not just a pass/fail grade.
 *
 * This route does NOT do any of its own engineering math. It only:
 *   1. Validates the incoming request
 *   2. Builds a prompt describing the scenario + the already-computed result
 *   3. Sends that prompt to Claude
 *   4. Returns Claude's explanation to the frontend
 *
 * SECURITY: same pattern as Grid Toolkit — the ANTHROPIC_API_KEY only ever
 * lives on this server (via lib/claudeClient.js), never sent to the browser.
 *
 * EXPECTED REQUEST BODY:
 * {
 *   "scenarioType": "restoration" | "loadCheck" | "voltageDrop" | "derImpact" | "switchingTagging",
 *   "result": { ... },              // whatever the matching /api/evaluate/* route returned
 *   "traineeReasoning": "optional string — what the trainee THOUGHT before seeing the answer"
 * }
 */

const express = require("express");
const router = express.Router();
const { client, MODEL } = require("../lib/claudeClient");
const { perVisitorLimit, dailyLimit } = require("../lib/coachLimits");

// Every request here costs money, so cap how much text one can send.
const MAX_RESULT_CHARS = 6000;
const MAX_REASONING_CHARS = 1000;

// Human-readable description of each scenario, used to give Claude context.
// Keeping this centralized means if you add a 5th scenario later, you only
// need to add one entry here rather than rewriting prompt logic.
const SCENARIO_CONTEXT = {
  restoration:
    "A storm restoration prioritization scenario. Critical facilities (hospitals, etc.) are always restored first; otherwise sites are ranked by customers restored per crew-hour of repair time.",
  loadCheck:
    "A feeder/transformer load capacity scenario. Checks whether adding new load (e.g. EV chargers) pushes total demand past 80% of rated capacity, after applying a diversity factor to existing connected loads.",
  voltageDrop:
    "A voltage drop scenario for a conductor run. Checks whether percent voltage drop over a given wire size and length stays under a 5% limit.",
  derImpact:
    "A DER/solar interconnection scenario. Checks for reverse power flow risk (solar capacity vs. minimum daytime circuit load) and whether the proposed solar size exceeds a 15% fast-track screening threshold.",
  switchingTagging:
    "A switching and safety tagging scenario. The trainee isolated a work zone between Switch A and Switch B: each switch must be opened (de-energized) before it can be tagged, and both must be tagged before clearance is confirmed and the crew may start work. In the result, switchA and switchB are the switch states and clearanceConfirmed says whether the crew was cleared.",
};

const VALID_SCENARIO_TYPES = Object.keys(SCENARIO_CONTEXT);

function validateCoachInput(body) {
  if (!body || typeof body !== "object") {
    throw new Error("Request body must be an object.");
  }
  if (!VALID_SCENARIO_TYPES.includes(body.scenarioType)) {
    throw new Error(
      `"scenarioType" must be one of: ${VALID_SCENARIO_TYPES.join(", ")}`
    );
  }
  if (!body.result || typeof body.result !== "object") {
    throw new Error('"result" is required and must be the object returned by the matching /api/evaluate/* route.');
  }
  if (JSON.stringify(body.result).length > MAX_RESULT_CHARS) {
    throw new Error("That result is too long to explain. Try fewer entries.");
  }
  // traineeReasoning is optional, but if present, must be a string
  if (body.traineeReasoning !== undefined && typeof body.traineeReasoning !== "string") {
    throw new Error('"traineeReasoning" must be a string if provided.');
  }
  if (body.traineeReasoning && body.traineeReasoning.length > MAX_REASONING_CHARS) {
    throw new Error(`Keep your reasoning under ${MAX_REASONING_CHARS} characters.`);
  }
}

// POST /api/coach
// Order matters: bad requests are rejected before they count toward the daily limit.
function validateRequest(req, res, next) {
  try {
    validateCoachInput(req.body);
    next();
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
}

router.post("/", perVisitorLimit, validateRequest, dailyLimit, async (req, res) => {
  try {
    const { scenarioType, result, traineeReasoning } = req.body;
    const scenarioDescription = SCENARIO_CONTEXT[scenarioType];

    // Build the prompt. We hand Claude the ALREADY-COMPUTED correct result —
    // Claude is not being asked to do the engineering math itself, only to
    // explain it clearly. This keeps the actual grading deterministic and
    // trustworthy (it comes from logic/, not from an LLM), while using
    // Claude for the part it's actually good at: teaching.
    const promptParts = [
      `You are a senior utility engineer mentoring a new hire preparing for a job at an electric utility. Do not name or speak for any specific utility company.`,
      `Scenario type: ${scenarioDescription}`,
      `Here is the computed result of this scenario: ${JSON.stringify(result)}`,
    ];

    if (traineeReasoning) {
      promptParts.push(
        `The trainee's own reasoning before seeing the answer was: "${traineeReasoning}"`
      );
      promptParts.push(
        `Compare their reasoning to the correct result. Point out what they got right, and gently correct any misunderstanding.`
      );
    } else {
      promptParts.push(
        `Explain WHY this is the correct result in plain language, as if coaching someone new to the job.`
      );
    }

    promptParts.push(
      `Keep your response to 3-5 sentences. Be encouraging but precise. Avoid restating raw numbers that are already visible in the result — focus on the REASONING.`
    );

    const prompt = promptParts.join("\n\n");

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 400,
      messages: [{ role: "user", content: prompt }],
    });

    // response.content is an array of blocks (usually just one "text" block
    // for a simple prompt like this) — same shape you already handled in
    // Grid Toolkit's Grid Assistant chat route.
    const feedbackText = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    res.json({ success: true, feedback: feedbackText });
  } catch (error) {
    // Input was already validated, so this is a Claude API problem. Log the
    // details here; don't send them to the browser.
    console.error("Coaching request failed:", error.message);
    res.status(502).json({
      success: false,
      error: "The AI mentor isn't available right now. Please try again in a moment.",
    });
  }
});

module.exports = router;