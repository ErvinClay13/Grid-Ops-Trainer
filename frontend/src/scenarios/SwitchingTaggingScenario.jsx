/**
 * SwitchingTaggingScenario.jsx
 */
import { useState } from "react";
import CoachingPanel from "../components/CoachingPanel";
import InfoTooltip from "../components/InfoTooltip";
import PageHeader from "../components/PageHeader";
import { primaryButtonStyle, secondaryButtonStyle } from "../components/formStyles";

// Functional status colors - these carry fixed safety meaning (like a real
// one-line diagram legend) rather than following the app's accent theme.
const STATE_COLORS = {
  closed: "#15795A", // energized
  open: "#62666D", // de-energized
  tagged: "#C73231", // tagged / locked out
  cleared: "#2A6DB3", // cleared for work
};

const STATE_LABELS = {
  closed: "Closed (energized)",
  open: "Open (de-energized)",
  tagged: "Tagged (locked out)",
};

function SwitchNode({ name, state, label, onClick }) {
  return (
    <div style={{ textAlign: "center" }}>
      <button
        onClick={onClick}
        disabled={state === "tagged"}
        aria-label={`${name}: ${STATE_LABELS[state]}`}
        style={{
          width: "68px",
          height: "68px",
          borderRadius: "50%",
          border: "none",
          background: STATE_COLORS[state],
          color: "#fff",
          fontSize: "0.75rem",
          fontWeight: 600,
          fontFamily: "var(--font-body)",
          cursor: state === "tagged" ? "default" : "pointer",
          transition: "background 0.2s",
        }}
      >
        {state === "closed" ? "CLOSED" : state === "open" ? "OPEN" : "TAGGED"}
      </button>
      <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", marginTop: "6px" }}>{label}</div>
    </div>
  );
}

export default function SwitchingTaggingScenario() {
  const [switchA, setSwitchA] = useState("closed");
  const [switchB, setSwitchB] = useState("closed");
  const [clearanceConfirmed, setClearanceConfirmed] = useState(false);
  const [log, setLog] = useState([]);

  function logAction(text) {
    const time = new Date().toLocaleTimeString();
    setLog((prev) => [...prev, `[${time}] ${text}`]);
  }

  // A switch can only move forward one step at a time: closed -> open -> tagged.
  // Enforces the real safety rule - you cannot tag an energized switch.
  function advanceSwitch(which) {
    const current = which === "A" ? switchA : switchB;
    const setFn = which === "A" ? setSwitchA : setSwitchB;

    if (current === "closed") {
      setFn("open");
      logAction(`Switch ${which} opened - de-energized`);
    } else if (current === "open") {
      setFn("tagged");
      logAction(`Safety tag applied to Switch ${which}`);
    }
  }

  const bothTagged = switchA === "tagged" && switchB === "tagged";
  const nextStep = clearanceConfirmed
    ? "The crew is cleared to work. Press Restore when the job is done."
    : bothTagged
      ? "Both switches are tagged. Confirm clearance."
      : switchA === "closed" || switchB === "closed"
        ? "Open both switches to de-energize the work zone."
        : "Both switches are open. Tag them so nobody closes them.";
  const workZoneColor = clearanceConfirmed
    ? STATE_COLORS.cleared
    : bothTagged
      ? STATE_COLORS.tagged
      : switchA === "closed" || switchB === "closed"
        ? STATE_COLORS.closed
        : STATE_COLORS.open;

  function confirmClearance() {
    if (!bothTagged) return; // guard: cannot confirm clearance early
    setClearanceConfirmed(true);
    logAction("Clearance confirmed - crew cleared to work on segment");
  }

  // Restore reverses the whole sequence in one action, the way a real
  // operator closes out a job: remove tags, close switches, re-energize.
  function restore() {
    setClearanceConfirmed(false);
    setSwitchA("closed");
    setSwitchB("closed");
    logAction("Tags removed, switches closed - segment re-energized");
  }

  // Builds a plain-text version of the log and triggers a browser download.
  // Mirrors the real-world requirement to "maintain operating log,
  // interruption reports and associated records" - the log needs to be
  // something an operator can actually save/hand off, not just on-screen.
  function downloadLog() {
    const header = `Switching & Tagging Operating Log\nGenerated: ${new Date().toLocaleString()}\n\n`;
    const body = log.length ? log.join("\n") : "No actions recorded.";
    const blob = new Blob([header + body], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `switching-log-${Date.now()}.txt`;
    link.click();

    URL.revokeObjectURL(url); // free the memory once the download starts
  }

  return (
    <div>
      <PageHeader title="Switching & Safety Tagging">
        Isolate the work zone, apply tags, and confirm clearance before the crew can work. Reverse the
        sequence with Restore when the job is done.
      </PageHeader>

      <div className="one-line">
        <div style={{ textAlign: "center", color: "var(--text-dim)", fontSize: "0.8rem" }}>Source</div>
        <div className="wire" />

        <SwitchNode
          name="Switch A"
          state={switchA}
          label={
            <>
              Switch A{" "}
              <InfoTooltip text="Press to move one step: closed, then open, then tagged. A switch must be open before it can be tagged." />
            </>
          }
          onClick={() => advanceSwitch("A")}
        />

        <div className="wire" />

        <div
          style={{
            width: "110px",
            height: "44px",
            background: workZoneColor,
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: "0.75rem",
            fontFamily: "var(--font-body)",
          }}
        >
          Work Zone
        </div>

        <div className="wire" />

        <SwitchNode
          name="Switch B"
          state={switchB}
          label={
            <>
              Switch B{" "}
              <InfoTooltip text="Press to move one step: closed, then open, then tagged. A switch must be open before it can be tagged." />
            </>
          }
          onClick={() => advanceSwitch("B")}
        />

        <div className="wire" />
        <div style={{ textAlign: "center", color: "var(--text-dim)", fontSize: "0.8rem" }}>Load</div>
      </div>

      <div style={{ marginBottom: "20px" }}>
        {Object.entries(STATE_LABELS).map(([key, label]) => (
          <span
            key={key}
            style={{
              marginRight: "18px",
              display: "inline-block",
              marginBottom: "6px",
              fontSize: "0.8rem",
              color: "var(--text-dim)",
            }}
          >
            <span
              style={{
                display: "inline-block",
                width: "9px",
                height: "9px",
                background: STATE_COLORS[key],
                marginRight: "6px",
                borderRadius: "50%",
              }}
            />
            {label}
          </span>
        ))}
      </div>

      <p className="next-step" role="status">
        {nextStep}
      </p>

      <div style={{ display: "flex", gap: "10px", marginBottom: "24px", flexWrap: "wrap" }}>
        <button
          onClick={confirmClearance}
          disabled={!bothTagged || clearanceConfirmed}
          style={{
            ...primaryButtonStyle,
            opacity: !bothTagged || clearanceConfirmed ? 0.5 : 1,
            cursor: !bothTagged || clearanceConfirmed ? "default" : "pointer",
          }}
        >
          Confirm Clearance
        </button>
        <button onClick={restore} style={secondaryButtonStyle}>
          Restore
        </button>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "8px",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              color: "var(--accent)",
            }}
          >
            Operating log
          </div>
          <button
            onClick={downloadLog}
            style={{
              ...secondaryButtonStyle,
              padding: "4px 10px",
              fontSize: "0.75rem",
            }}
          >
            Download log
          </button>
        </div>
        <div
          style={{
            background: "var(--panel)",
            border: "1px solid var(--border)",
            borderRadius: "4px",
            padding: "14px 16px",
            fontSize: "0.8rem",
            color: "var(--text)",
            maxHeight: "160px",
            overflowY: "auto",
          }}
        >
          {log.length === 0 ? (
            <div style={{ color: "var(--text-dim)" }}>No actions yet.</div>
          ) : (
            log.map((entry, i) => <div key={i}>{entry}</div>)
          )}
        </div>
      </div>

      {clearanceConfirmed && (
        <CoachingPanel scenarioType="switchingTagging" result={{ switchA, switchB, clearanceConfirmed }} />
      )}
    </div>
  );
}
