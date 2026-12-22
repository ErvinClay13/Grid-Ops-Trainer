/**
 * DerImpact.jsx
 * ---------------
 * UI for the DER/solar interconnection scenario. Trainee enters circuit
 * capacity, minimum daytime load, and proposed solar capacity — sees
 * reverse power flow risk and whether it needs a full engineering study.
 */
import { useState } from "react";
import { evaluateScenario } from "../api";
import CoachingPanel from "../components/CoachingPanel";
import FieldLabel from "../components/FieldLabel";
import PageHeader from "../components/PageHeader";
import Results from "../components/Results";
import MathBreakdown from "../components/MathBreakdown";
import { inputStyle, primaryButtonStyle, secondaryButtonStyle } from "../components/formStyles";

export default function DerImpact() {
  const [circuitCapacityKW, setCircuitCapacityKW] = useState("");
  const [circuitMinDaytimeLoadKW, setCircuitMinDaytimeLoadKW] = useState("");
  const [solarCapacityKW, setSolarCapacityKW] = useState("");
  const [result, setResult] = useState(null);
  const [submittedInputs, setSubmittedInputs] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function fillExample() {
    setCircuitCapacityKW("5000");
    setCircuitMinDaytimeLoadKW("1200");
    setSolarCapacityKW("600");
    setResult(null);
    setError(null);
  }

  async function handleSubmit() {
    setError(null);
    setResult(null);
    setShowMath(false);
    setLoading(true);
    try {
      const payload = {
        circuitCapacityKW: Number(circuitCapacityKW),
        circuitMinDaytimeLoadKW: Number(circuitMinDaytimeLoadKW),
        solarCapacityKW: Number(solarCapacityKW),
      };
      const evaluated = await evaluateScenario("der-impact", payload);
      setResult(evaluated);
      setSubmittedInputs(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function buildMathSteps() {
    if (!result || !submittedInputs) return [];
    const { circuitCapacityKW, circuitMinDaytimeLoadKW, solarCapacityKW } = submittedInputs;
    const { reverseFlowRisk, percentPenetration, screeningLimitPercent, needsFullStudy } = result;

    return [
      {
        label: "Step 1 — Check reverse power flow risk",
        formula: `${solarCapacityKW} kW solar ${reverseFlowRisk ? ">" : "≤"} ${circuitMinDaytimeLoadKW} kW min daytime load → ${
          reverseFlowRisk ? "Risk present" : "No risk"
        }`,
      },
      {
        label: "Step 2 — Calculate % penetration of circuit capacity",
        formula: `${solarCapacityKW} ÷ ${circuitCapacityKW} × 100 = ${percentPenetration}%`,
      },
      {
        label: "Step 3 — Compare penetration to the fast-track screening limit",
        formula: `${percentPenetration}% ${needsFullStudy ? ">" : "≤"} ${screeningLimitPercent}% → ${
          needsFullStudy ? "Full study required" : "Passes fast-track screening"
        }`,
      },
    ];
  }

  const isGood = result ? !result.reverseFlowRisk && !result.needsFullStudy : false;

  return (
    <div>
      <PageHeader title="DER / Solar Interconnection Impact" onExample={fillExample}>
        Check a proposed solar interconnection for reverse power flow risk and screening thresholds.
      </PageHeader>
      <div className="card">
        <div className="form-grid">
          <div>
            <FieldLabel
              htmlFor="circuit-capacity-kw"
              tip="The total rated capacity of the circuit this solar system would connect to."
            >
              Circuit capacity (kW)
            </FieldLabel>
            <input
              id="circuit-capacity-kw"
              type="number"
              inputMode="decimal"
              value={circuitCapacityKW}
              onChange={(e) => setCircuitCapacityKW(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
          <div>
            <FieldLabel
              htmlFor="min-daytime-load-kw"
              tip="The lightest load this circuit sees during the day — the moment solar output is most likely to exceed everything else being drawn."
            >
              Min daytime load (kW)
            </FieldLabel>
            <input
              id="min-daytime-load-kw"
              type="number"
              inputMode="decimal"
              value={circuitMinDaytimeLoadKW}
              onChange={(e) => setCircuitMinDaytimeLoadKW(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
          <div>
            <FieldLabel
              htmlFor="proposed-solar-capacity-kw"
              tip="The size of the solar system being proposed for interconnection."
            >
              Proposed solar capacity (kW)
            </FieldLabel>
            <input
              id="proposed-solar-capacity-kw"
              type="number"
              inputMode="decimal"
              value={solarCapacityKW}
              onChange={(e) => setSolarCapacityKW(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
        </div>

        <button onClick={handleSubmit} disabled={loading} style={primaryButtonStyle}>
          {loading ? "Calculating…" : "Assess interconnection"}
        </button>
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      {result && (
        <Results>
          <div
            style={{
              border: `1px solid ${isGood ? "var(--pass)" : "var(--fail)"}`,
              boxShadow: `0 0 24px -8px ${isGood ? "var(--pass)" : "var(--fail)"}`,
              background: "var(--panel-2)",
              borderRadius: "6px",
              padding: "20px 24px",
              marginTop: "20px",
            }}
          >
            <div style={{ display: "flex", gap: "20px", marginBottom: "16px", flexWrap: "wrap" }}>
              <StatusChip label="Reverse flow risk" isBad={result.reverseFlowRisk} />
              <StatusChip label="Needs full study" isBad={result.needsFullStudy} />
            </div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.95rem",
                color: "var(--text)",
                marginBottom: "12px",
              }}
            >
              Penetration: {result.percentPenetration}% (screening limit {result.screeningLimitPercent}%)
            </div>
            <p style={{ margin: 0, lineHeight: 1.5 }}>{result.verdict}</p>
          </div>
          <CoachingPanel scenarioType="derImpact" result={result} />

          {!showMath && (
            <button onClick={() => setShowMath(true)} style={{ ...secondaryButtonStyle, marginTop: "12px" }}>
              Show the math
            </button>
          )}
          {showMath && <MathBreakdown steps={buildMathSteps()} />}
        </Results>
      )}
    </div>
  );
}

function StatusChip({ label, isBad }) {
  return (
    <div
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.8rem",
        color: isBad ? "var(--fail)" : "var(--pass)",
      }}
    >
      {label}: {isBad ? "YES" : "NO"}
    </div>
  );
}
