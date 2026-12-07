export default function Field({ id, label, error, hint, children }) {
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {children}
    {hint && <small id={`${id}-hint`}>{hint}</small>}
    <p id={`${id}-error`} className="error" hidden={!error}>{error}</p>
  </div>;
}
