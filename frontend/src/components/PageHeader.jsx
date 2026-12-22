/**
 * PageHeader.jsx
 * ----------------
 * Title and one-line description at the top of every scenario. Pass
 * `onExample` to show a button that fills the form with realistic numbers.
 */
export default function PageHeader({ title, onExample, children }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      <p>{children}</p>
      {onExample && (
        <button type="button" className="example-button" onClick={onExample}>
          Fill in an example
        </button>
      )}
    </header>
  );
}
