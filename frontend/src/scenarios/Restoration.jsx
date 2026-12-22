/**
 * Restoration.jsx
 * -----------------
 * UI for the storm restoration scenario. Trainee builds a list of affected
 * sites (name, customers affected, repair time, critical facility flag),
 * submits it, and sees the ranked restoration order.
 *
 * Includes InfoTooltip on each field and a "Show the math" button that
 * breaks down the priority score calculation for every non-critical site.
 */
import { useState } from "react";
import { evaluateScenario } from "../api";
import CoachingPanel from "../components/CoachingPanel";
import InfoTooltip from "../components/InfoTooltip";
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

const EMPTY_SITE = {
  name: "",
  customersAffected: "",
  estimatedRepairTimeHours: "",
  isCriticalFacility: false,
};

export default function Restoration() {
  const [sites, setSites] = useState([{ ...EMPTY_SITE }, { ...EMPTY_SITE }]);
  const [result, setResult] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function updateSite(index, field, value) {
    const next = [...sites];
    next[index] = { ...next[index], [field]: value };
    setSites(next);
  }

  function addSite() {
    setSites([...sites, { ...EMPTY_SITE }]);
  }

  function removeSite(index) {
    setSites(sites.filter((_, i) => i !== index));
  }

  function fillExample() {
    setSites([
      {
        name: "Feeder 12",
        customersAffected: "500",
        estimatedRepairTimeHours: "2",
        isCriticalFacility: false,
      },
      {
        name: "Hospital tie",
        customersAffected: "50",
        estimatedRepairTimeHours: "3",
        isCriticalFacility: true,
      },
      {
        name: "Feeder 7",
        customersAffected: "120",
        estimatedRepairTimeHours: "4",
        isCriticalFacility: false,
      },
    ]);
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
        sites: sites.map((s) => ({
          name: s.name,
          customersAffected: Number(s.customersAffected),
          estimatedRepairTimeHours: Number(s.estimatedRepairTimeHours),
          isCriticalFacility: s.isCriticalFacility,
        })),
      };
      const evaluated = await evaluateScenario("restoration", payload);
      setResult(evaluated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // One math step per site: critical facilities get a plain-English note,
  // everyone else gets the actual division that produced their priority score.
  function buildMathSteps() {
    if (!result) return [];
    return result.map((site) => ({
      label: `${site.name}${site.isCriticalFacility ? " (critical facility)" : ""}`,
      formula: site.isCriticalFacility
        ? "Critical facilities skip the scoring — always restored first."
        : `${site.customersAffected} customers ÷ ${site.estimatedRepairTimeHours} hrs = ${site.priorityScore} customers/hr → rank #${site.rank}`,
    }));
  }

  return (
    <div>
      <PageHeader title="Storm Restoration Prioritization" onExample={fillExample}>
        A storm has knocked out multiple sites at once. Rank the order crews should restore power.
      </PageHeader>

      {sites.map((site, i) => (
        <div key={i} className="card site-card">
          <div style={{ marginBottom: "16px" }}>
            <FieldLabel
              htmlFor={`site-name-${i}`}
              tip="A label for this site — e.g. a feeder or substation name. Doesn't affect the math, just identifies the row."
            >
              Site name
            </FieldLabel>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                id={`site-name-${i}`}
                value={site.name}
                onChange={(e) => updateSite(i, "name", e.target.value)}
                style={{ ...inputStyle, flex: 1, minWidth: 0 }}
              />
              {sites.length > 1 && (
                <button onClick={() => removeSite(i)} style={removeButtonStyle}>
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="form-grid">
            <div>
              <FieldLabel htmlFor={`site-customers-${i}`} tip="How many customers lost power at this site.">
                Customers affected
              </FieldLabel>
              <input
                id={`site-customers-${i}`}
                type="number"
                inputMode="decimal"
                value={site.customersAffected}
                onChange={(e) => updateSite(i, "customersAffected", e.target.value)}
                style={{ ...inputStyle, width: "100%" }}
              />
            </div>
            <div>
              <FieldLabel htmlFor={`site-hours-${i}`} tip="How many hours a crew needs to fix this site.">
                Estimated repair time (hrs)
              </FieldLabel>
              <input
                id={`site-hours-${i}`}
                type="number"
                inputMode="decimal"
                value={site.estimatedRepairTimeHours}
                onChange={(e) => updateSite(i, "estimatedRepairTimeHours", e.target.value)}
                style={{ ...inputStyle, width: "100%" }}
              />
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: "10px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-dim)" }}>
                <input
                  type="checkbox"
                  checked={site.isCriticalFacility}
                  onChange={(e) => updateSite(i, "isCriticalFacility", e.target.checked)}
                />
                Critical facility
                <InfoTooltip text="Hospitals, water treatment plants, 911 centers, etc. These are always restored first, regardless of customer count." />
              </label>
            </div>
          </div>
        </div>
      ))}

      <button onClick={addSite} style={secondaryButtonStyle}>
        + Add another site
      </button>

      <div style={{ marginTop: "20px" }}>
        <button onClick={handleSubmit} disabled={loading} style={primaryButtonStyle}>
          {loading ? "Calculating…" : "Rank restoration order"}
        </button>
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      {result && (
        <Results>
          {result.map((site) => (
            <div
              key={site.rank}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--panel-2)",
                border: "1px solid var(--border)",
                borderRadius: "6px",
                padding: "14px 18px",
                marginBottom: "8px",
              }}
            >
              <div>
                <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "0.9rem" }}>
                  #{site.rank} — {site.name}
                </div>
                <div style={{ color: "var(--text-dim)", fontSize: "0.85rem", marginTop: "4px" }}>
                  {site.reason}
                </div>
              </div>
            </div>
          ))}
          <CoachingPanel scenarioType="restoration" result={result} />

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
