/**
 * LoadCheck.jsx
 * ---------------
 * UI for the feeder/transformer load capacity scenario. Trainee enters
 * rated capacity, a list of existing connected loads, a diversity factor,
 * and a proposed new load — then sees whether it overloads the equipment.
 *
 * Two teaching aids added on top of the base form:
 *   - InfoTooltip next to each field label, explaining what it means
 *   - A "Show the math" button (appears after coaching) that walks through
 *     the exact step-by-step calculation using the real submitted numbers
 */
import { useState } from "react";
import { evaluateScenario } from "../api";
import CoachingPanel from "../components/CoachingPanel";
import ResultReadout from "../components/ResultReadout";
import FieldLabel from "../components/FieldLabel";
import PageHeader from "../components/PageHeader";
import Results from "../components/Results";
import MathBreakdown from "../components/MathBreakdown";
import {
  inputStyle,
  primaryButtonStyle,
  secondaryButtonStyle,
  removeButtonStyle,
} from "../components/formStyles";

export default function LoadCheck() {
  const [ratedCapacityKVA, setRatedCapacityKVA] = useState("");
  const [connectedLoads, setConnectedLoads] = useState(["", ""]);
  const [diversityFactor, setDiversityFactor] = useState("");
  const [newLoadKW, setNewLoadKW] = useState("");
  const [result, setResult] = useState(null);
  // Snapshot of the exact inputs used for the calculation that produced
  // `result` — kept separate from the live form state so "Show the math"
  // stays accurate even if the trainee edits the fields afterward.
  const [submittedInputs, setSubmittedInputs] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function updateLoad(index, value) {
    const next = [...connectedLoads];
    next[index] = value;
    setConnectedLoads(next);
  }

  function fillExample() {
    setRatedCapacityKVA("500");
    setDiversityFactor("0.7");
    setConnectedLoads(["150", "180", "165", "40"]);
    setNewLoadKW("60");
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
        ratedCapacityKVA: Number(ratedCapacityKVA),
        connectedLoadsKW: connectedLoads.map(Number),
        diversityFactor: Number(diversityFactor),
        newLoadKW: Number(newLoadKW),
      };
      const evaluated = await evaluateScenario("load-check", payload);
      setResult(evaluated);
      setSubmittedInputs(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Builds the step-by-step breakdown from the actual submitted numbers +
  // the result the backend computed from them.
  function buildMathSteps() {
    if (!result || !submittedInputs) return [];

    return [
      {
        label: "Step 1 — Add up existing loads",
        formula: `${submittedInputs.connectedLoadsKW.join(" + ")} = ${result.sumConnectedLoadsKW} kW`,
      },
      {
        label: "Step 2 — Apply the diversity factor",
        formula: `${result.sumConnectedLoadsKW} × ${submittedInputs.diversityFactor} = ${result.diversifiedLoadKW} kW`,
      },
      {
        label: "Step 3 — Add the proposed new load",
        formula: `${result.diversifiedLoadKW} + ${submittedInputs.newLoadKW} = ${result.totalDemandKW} kW`,
      },
      {
        label: "Step 4 — Calculate the safe threshold (80% of rated capacity)",
        formula: `${submittedInputs.ratedCapacityKVA} × 0.8 = ${result.safeThresholdKW} kW`,
      },
      {
        label: "Step 5 — Compare total demand to the safe threshold",
        formula: `${result.totalDemandKW} kW ${result.isOverloaded ? ">" : "≤"} ${result.safeThresholdKW} kW → ${
          result.isOverloaded ? "Overloaded" : "Within limits"
        } (${result.percentOfRatedCapacity}% of rated capacity)`,
      },
    ];
  }

  return (
    <div>
      <PageHeader title="Feeder / Transformer Load Check" onExample={fillExample}>
        Check whether adding new load — like a cluster of EV chargers — overloads existing equipment.
      </PageHeader>
      <div className="card">
        <div className="form-grid">
          <div>
            <FieldLabel
              htmlFor="rated-capacity-kva"
              tip="The equipment's nameplate rating — the maximum load it's built to handle, stamped right on the transformer or feeder."
            >
              Rated capacity (kVA)
            </FieldLabel>
            <input
              id="rated-capacity-kva"
              type="number"
              inputMode="decimal"
              value={ratedCapacityKVA}
              onChange={(e) => setRatedCapacityKVA(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
          <div>
            <FieldLabel
              htmlFor="diversity-factor"
              tip="Accounts for the fact that not every customer uses full load at the same time. A lower number means less overlap in usage; closer to 1 means loads tend to peak together."
            >
              Diversity factor (0–1)
            </FieldLabel>
            <input
              id="diversity-factor"
              type="number"
              inputMode="decimal"
              step="0.01"
              value={diversityFactor}
              onChange={(e) => setDiversityFactor(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
        </div>

        <FieldLabel tip="The load already on this equipment from current customers. Add one entry per load source, or just a few representative values.">
          Existing connected loads (kW)
        </FieldLabel>
        {connectedLoads.map((load, i) => (
          <div key={i} style={{ display: "flex", gap: "10px", marginBottom: "8px" }}>
            <input
              type="number"
              inputMode="decimal"
              placeholder={`Load ${i + 1} (kW)`}
              aria-label={`Existing load ${i + 1} in kW`}
              value={load}
              onChange={(e) => updateLoad(i, e.target.value)}
              style={{ ...inputStyle, flex: 1, minWidth: 0 }}
            />
            {connectedLoads.length > 1 && (
              <button
                onClick={() => setConnectedLoads(connectedLoads.filter((_, idx) => idx !== i))}
                style={removeButtonStyle}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        <button onClick={() => setConnectedLoads([...connectedLoads, ""])} style={secondaryButtonStyle}>
          + Add another load
        </button>

        <div style={{ marginTop: "18px" }}>
          <FieldLabel
            htmlFor="proposed-new-load-kw"
            tip="The new load you're considering adding — for example, a cluster of EV chargers being installed on this circuit."
          >
            Proposed new load (kW)
          </FieldLabel>
          <input
            id="proposed-new-load-kw"
            type="number"
            inputMode="decimal"
            value={newLoadKW}
            onChange={(e) => setNewLoadKW(e.target.value)}
            style={{ ...inputStyle, width: "100%" }}
          />
        </div>

        <div style={{ marginTop: "20px" }}>
          <button onClick={handleSubmit} disabled={loading} style={primaryButtonStyle}>
            {loading ? "Calculating…" : "Check load capacity"}
          </button>
        </div>
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      {result && (
        <Results>
          <ResultReadout
            verdict={result.verdict}
            isGood={!result.isOverloaded}
            metrics={[
              { label: "Sum of connected loads", value: `${result.sumConnectedLoadsKW} kW` },
              { label: "Diversified load", value: `${result.diversifiedLoadKW} kW` },
              { label: "Total demand", value: `${result.totalDemandKW} kW` },
              { label: "Safe threshold (80%)", value: `${result.safeThresholdKW} kW` },
              { label: "% of rated capacity", value: `${result.percentOfRatedCapacity}%` },
            ]}
          />
          <CoachingPanel scenarioType="loadCheck" result={result} />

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
