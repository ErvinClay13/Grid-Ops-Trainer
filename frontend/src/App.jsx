/**
 * App.jsx
 * --------
 * Top-level layout: navigation listing the scenarios (a sidebar on wide
 * screens, scrolling tabs on phones) and a main panel showing the selected
 * one. The selection is kept in the URL hash, so a refresh or a shared link
 * opens the same scenario.
 */
import { useEffect, useRef, useState } from "react";
import { wakeServer } from "./api";
import Restoration from "./scenarios/Restoration";
import LoadCheck from "./scenarios/LoadCheck";
import VoltageDrop from "./scenarios/VoltageDrop";
import DerImpact from "./scenarios/DerImpact";
import SwitchingTagging from "./scenarios/SwitchingTaggingScenario";

const SCENARIOS = [
  { id: "restoration", label: "Storm Restoration", Component: Restoration },
  { id: "loadCheck", label: "Load Capacity Check", Component: LoadCheck },
  { id: "voltageDrop", label: "Voltage Drop", Component: VoltageDrop },
  { id: "derImpact", label: "DER Interconnection", Component: DerImpact },
  { id: "switchingTagging", label: "Switching & Tagging", Component: SwitchingTagging },
];

const scenarioFromUrl = () =>
  SCENARIOS.find((s) => s.id === window.location.hash.slice(1)) ?? SCENARIOS[0];

// Contacts the backend as soon as the page opens. Free hosting puts it to
// sleep, so say what's happening if it takes more than a moment.
function useServerNote() {
  const [note, setNote] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () => active && setNote("Starting the server. This can take up to a minute after a quiet spell."),
      2500
    );
    wakeServer()
      .then(() => active && setNote(null))
      .catch(() => active && setNote("The server isn't responding, so results may not load. Try refreshing in a minute."))
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return note;
}

export default function App() {
  const [active, setActive] = useState(scenarioFromUrl);
  const navRef = useRef(null);
  const serverNote = useServerNote();
  const ActiveComponent = active.Component;

  useEffect(() => {
    const onHashChange = () => {
      setActive(scenarioFromUrl());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Keep the selected tab visible in the phone layout's scrolling row.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector('[aria-current="page"]');
    if (tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [active]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">Grid Ops Trainer</div>
        <div className="brand-note">Not affiliated with ComEd</div>
        <nav className="nav" ref={navRef} aria-label="Scenarios">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={s.id === active.id ? "page" : undefined}
              onClick={() => {
                window.location.hash = s.id;
              }}
            >
              {s.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        {serverNote && (
          <p className="server-note" role="status">
            {serverNote}
          </p>
        )}
        <ActiveComponent />
      </main>
    </div>
  );
}
