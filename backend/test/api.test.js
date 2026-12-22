// Run with: npm test. Claude is replaced with a stand-in, so this costs nothing.
process.env.ANTHROPIC_API_KEY = "test";
process.env.COACH_VISITOR_LIMIT = "6";
process.env.COACH_DAILY_LIMIT = "8";

const test = require("node:test");
const assert = require("node:assert/strict");
const { client } = require("../lib/claudeClient");

let calls = [];
client.messages.create = async (request) => {
  calls.push(request);
  return { content: [{ type: "text", text: "Well done." }] };
};

const app = require("../server");
let server, base;
test.before(() => new Promise((done) => {
  server = app.listen(0, () => {
    base = `http://localhost:${server.address().port}`;
    done();
  });
}));
test.after(() => server.close());

const post = (path, body, visitor = "10.0.0.1") =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": visitor },
    body: JSON.stringify(body),
  });

test("coaching works for all five scenarios", async () => {
  for (const scenarioType of ["restoration", "loadCheck", "voltageDrop", "derImpact", "switchingTagging"]) {
    const res = await post("/api/coach", { scenarioType, result: { ok: true } });
    assert.equal(res.status, 200, scenarioType);
    assert.equal((await res.json()).feedback, "Well done.");
  }
  assert.match(calls.at(-1).messages[0].content, /both must be tagged/);
});

test("bad or oversized requests never reach Claude", async () => {
  calls = [];
  const bad = [
    { scenarioType: "nope", result: {} },
    { scenarioType: "loadCheck" },
    { scenarioType: "loadCheck", result: { x: "a".repeat(7000) } },
    { scenarioType: "loadCheck", result: {}, traineeReasoning: "a".repeat(1001) },
  ];
  for (const body of bad) assert.equal((await post("/api/coach", body, "10.0.0.2")).status, 400);
  assert.equal(calls.length, 0);
});

test("a Claude failure gives a plain message without internal details", async () => {
  const working = client.messages.create;
  client.messages.create = async () => { throw new Error("secret detail"); };
  const res = await post("/api/coach", { scenarioType: "loadCheck", result: {} }, "10.0.0.3");
  client.messages.create = working;
  assert.equal(res.status, 502);
  assert.doesNotMatch((await res.json()).error, /secret/);
});

test("one visitor is limited without blocking others, then the daily cap stops everyone", async () => {
  const body = { scenarioType: "loadCheck", result: {} };
  assert.equal((await post("/api/coach", body)).status, 200); // 6th from this visitor, 7th today
  assert.equal((await post("/api/coach", body)).status, 429);
  assert.equal((await post("/api/coach", body, "10.0.0.4")).status, 200); // 8th today
  const res = await post("/api/coach", body, "10.0.0.5");
  assert.equal(res.status, 429);
  assert.match((await res.json()).error, /limit for today/);
});

test("all four calculations answer, even after coaching is capped", async () => {
  const calculate = async (path, body) => (await (await post(`/api/evaluate/${path}`, body)).json()).result;

  const drop = await calculate("voltage-drop", { currentAmps: 40, lengthFt: 150, awgSize: "10", nominalVoltage: 240 });
  assert.equal(drop.percentVoltageDrop, 6.05);
  assert.equal(drop.exceedsLimit, true);

  const load = await calculate("load-check", { ratedCapacityKVA: 500, connectedLoadsKW: [50, 80, 65, 40], diversityFactor: 0.7, newLoadKW: 60 });
  assert.equal(load.totalDemandKW, 224.5);
  assert.equal(load.isOverloaded, false);

  const solar = await calculate("der-impact", { circuitCapacityKW: 5000, circuitMinDaytimeLoadKW: 1200, solarCapacityKW: 600 });
  assert.equal(solar.percentPenetration, 12);
  assert.equal(solar.needsFullStudy, false);

  const order = await calculate("restoration", { sites: [
    { name: "Feeder", customersAffected: 500, estimatedRepairTimeHours: 2, isCriticalFacility: false },
    { name: "Hospital", customersAffected: 50, estimatedRepairTimeHours: 3, isCriticalFacility: true },
  ] });
  assert.deepEqual(order.map((site) => site.name), ["Hospital", "Feeder"]);
});
