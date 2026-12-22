/**
 * FieldLabel.jsx
 * ----------------
 * A form label with an optional "?" tooltip beside it. `htmlFor` ties the
 * label to its input, so tapping the label focuses the field and screen
 * readers announce it. The tooltip button stays outside the <label> element.
 */
import InfoTooltip from "./InfoTooltip";

export default function FieldLabel({ htmlFor, tip, children }) {
  return (
    <div className="field-label">
      {htmlFor ? <label htmlFor={htmlFor}>{children}</label> : <span>{children}</span>}
      {tip && <InfoTooltip text={tip} />}
    </div>
  );
}
