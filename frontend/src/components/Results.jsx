/**
 * Results.jsx
 * -------------
 * Wraps a scenario's results. Scrolls them into view when they appear, since
 * on a phone they land below the form where they're easy to miss.
 */
import { useEffect, useRef } from "react";

export default function Results({ children }) {
  const ref = useRef(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }, []);

  return (
    <section ref={ref} className="results" aria-label="Results">
      {children}
    </section>
  );
}
