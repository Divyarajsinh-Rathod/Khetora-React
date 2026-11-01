// Reusable component: a label placed above any input, select or textarea.
function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default Field;
