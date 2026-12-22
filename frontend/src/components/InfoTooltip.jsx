/**
 * InfoTooltip.jsx
 * -----------------
 * A small "?" button that toggles an explanation popover open/closed.
 * Closes automatically if you click ANYWHERE else on the page — this is
 * done by listening for clicks on the whole document and checking whether
 * the click happened inside this component's own DOM node (via a ref).
 * If it didn't, we close the popover.
 *
 * USAGE:
 *   <label>Rated capacity (kVA) <InfoTooltip text="..." /></label>
 *
 * Reusable across any scenario/field — not specific to Load Capacity Check.
 */
import { useState, useRef, useEffect, useLayoutEffect } from "react";

export default function InfoTooltip({ text }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const popoverRef = useRef(null);

  // Slide the popover left if it would run off the right edge of the screen.
  useLayoutEffect(() => {
    if (!open || !popoverRef.current) return;
    const box = popoverRef.current;
    box.style.left = "0px";
    const overflow = box.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
    if (overflow > 0) box.style.left = `${-overflow}px`;
  }, [open]);

  useEffect(() => {
    // Runs on every render where `open` changes — only need the listener
    // while the popover is actually open, but attaching/removing it
    // unconditionally in the effect body is simplest and still correct.
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <span ref={containerRef} style={{ position: "relative", display: "inline-block", marginLeft: "6px" }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="More info"
        style={{
          width: "22px",
          height: "22px",
          borderRadius: "50%",
          border: "1px solid var(--text-dim)",
          background: open ? "var(--accent)" : "transparent",
          color: open ? "var(--bg)" : "var(--text-dim)",
          fontSize: "0.7rem",
          fontWeight: 700,
          lineHeight: 1,
          padding: 0,
          verticalAlign: "middle",
        }}
      >
        ?
      </button>

      {open && (
        <div
          ref={popoverRef}
          style={{
            position: "absolute",
            top: "28px",
            zIndex: 20,
            width: "230px",
            background: "var(--panel)",
            border: "1px solid var(--accent)",
            borderRadius: "6px",
            padding: "12px 14px",
            fontSize: "0.8rem",
            fontFamily: "var(--font-body)",
            fontWeight: 400,
            color: "var(--text)",
            lineHeight: 1.45,
            boxShadow: "0 8px 24px -4px rgba(0,0,0,0.5)",
          }}
        >
          {text}
        </div>
      )}
    </span>
  );
}
