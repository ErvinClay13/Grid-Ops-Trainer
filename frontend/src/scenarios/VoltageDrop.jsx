/**
 * VoltageDrop.jsx
 * -----------------
 * UI for the voltage drop scenario. Trainee enters current, conductor
 * length, wire gauge, and nominal voltage — sees whether the run stays
 * within the acceptable voltage drop limit.
 */
import { useState } from "react";
import { evaluateScenario } from "../api";
import CoachingPanel from "../components/CoachingPanel";
import ResultReadout from "../components/ResultReadout";
import FieldLabel from "../components/FieldLabel";
import PageHeader from "../components/PageHeader";
import Results from "../components/Results";
import MathBreakdown from "../components/MathBreakdown";
import { inputStyle, primaryButtonStyle, secondaryButtonStyle } from "../components/formStyles";

// Must match the keys in backend logic/wireResistance.js
const AWG_OPTIONS = ["14", "12", "10", "8", "6", "4", "2", "1", "1/0", "2/0", "3/0", "4/0"];

export default function VoltageDrop() {
  const [currentAmps, setCurrentAmps] = useState("");
  const [lengthFt, setLengthFt] = useState("");
  const [awgSize, setAwgSize] = useState("10");
  const [nominalVoltage, setNominalVoltage] = useState("240");
  const [result, setResult] = useState(null);
  const [submittedInputs, setSubmittedInputs] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function fillExample() {
    setCurrentAmps("40");
    setLengthFt("150");
    setAwgSize("10");
    setNominalVoltage("240");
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
        currentAmps: Number(currentAmps),
        lengthFt: Number(lengthFt),
        awgSize,
        nominalVoltage: Number(nominalVoltage),
      };
      const evaluated = await evaluateScenario("voltage-drop", payload);
      setResult(evaluated);
      setSubmittedInputs(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Mirrors the formula in logic/voltageDrop.js:
  // %VD = (2 * I * L * R) / (1000 * V) * 100
  function buildMathSteps() {
    if (!result || !submittedInputs) return [];
    const { currentAmps, lengthFt, nominalVoltage } = submittedInputs;
    const { resistancePer1000Ft, percentVoltageDrop, voltsDropped, maxAcceptablePercent, exceedsLimit } =
      result;

    const numerator = 2 * currentAmps * lengthFt * resistancePer1000Ft;

    return [
      {
        label: "Step 1 — Look up conductor resistance",
        formula: `${awgSizeLabel(submittedInputs.awgSize)} AWG copper = ${resistancePer1000Ft} Ω per 1000 ft`,
      },
      {
        label: "Step 2 — Multiply current × round-trip length × resistance",
        formula: `2 × ${currentAmps}A × ${lengthFt}ft × ${resistancePer1000Ft} = ${round2(numerator)}`,
      },
      {
        label: "Step 3 — Divide by (1000 × nominal voltage), then ×100 for percent",
        formula: `${round2(numerator)} ÷ (1000 × ${nominalVoltage}) × 100 = ${percentVoltageDrop}%`,
      },
      {
        label: "Step 4 — Compare to the acceptable limit",
        formula: `${percentVoltageDrop}% ${exceedsLimit ? ">" : "≤"} ${maxAcceptablePercent}% → ${
          exceedsLimit ? "Fails" : "Passes"
        } (≈ ${voltsDropped} V dropped)`,
      },
    ];
  }

  function awgSizeLabel(size) {
    return size;
  }

  function round2(num) {
    return Math.round(num * 100) / 100;
  }

  return (
    <div>
      <PageHeader title="Voltage Drop Calculation" onExample={fillExample}>
        Check whether a conductor run stays within the acceptable voltage drop limit.
      </PageHeader>
      <div className="card">
        <div className="form-grid">
          <div>
            <FieldLabel
              htmlFor="current-a"
              tip="The amount of current, in amps, flowing through the conductor."
            >
              Current (A)
            </FieldLabel>
            <input
              id="current-a"
              type="number"
              inputMode="decimal"
              value={currentAmps}
              onChange={(e) => setCurrentAmps(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
          <div>
            <FieldLabel
              htmlFor="one-way-length-ft"
              tip="The distance from the source to the load, in one direction. The calculation accounts for the round trip automatically."
            >
              One-way length (ft)
            </FieldLabel>
            <input
              id="one-way-length-ft"
              type="number"
              inputMode="decimal"
              value={lengthFt}
              onChange={(e) => setLengthFt(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
        </div>

        <div className="form-grid">
          <div>
            <FieldLabel
              htmlFor="wire-gauge-awg"
              tip="Wire size. Smaller AWG numbers mean thicker wire with less resistance; larger numbers mean thinner wire with more resistance."
            >
              Wire gauge (AWG)
            </FieldLabel>
            <select
              id="wire-gauge-awg"
              value={awgSize}
              onChange={(e) => setAwgSize(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            >
              {AWG_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} AWG
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="nominal-voltage" tip="The system's rated voltage, e.g. 120V, 240V, or 480V.">
              Nominal voltage
            </FieldLabel>
            <input
              id="nominal-voltage"
              type="number"
              inputMode="decimal"
              value={nominalVoltage}
              onChange={(e) => setNominalVoltage(e.target.value)}
              style={{ ...inputStyle, width: "100%" }}
            />
          </div>
        </div>

        <button onClick={handleSubmit} disabled={loading} style={primaryButtonStyle}>
          {loading ? "Calculating…" : "Calculate voltage drop"}
        </button>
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
            isGood={!result.exceedsLimit}
            metrics={[
              {
                label: "Resistance (Ω / 1000 ft)",
                value: result.resistancePer1000Ft,
              },
              {
                label: "% voltage drop",
                value: `${result.percentVoltageDrop}%`,
              },
              { label: "Volts dropped", value: `${result.voltsDropped} V` },
              {
                label: "Max acceptable",
                value: `${result.maxAcceptablePercent}%`,
              },
            ]}
          />
          <CoachingPanel scenarioType="voltageDrop" result={result} />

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
