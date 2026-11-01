function Input({ label, className = "", labelClassName = "", ...props }) {
  return (
    <label className="block">
      <span
        className={`mb-2 block text-sm font-medium ${labelClassName}`}
        style={{ color: "var(--muted)" }}
      >
        {label}
      </span>
      <input
        className={`w-full rounded-2xl border px-4 py-3 text-sm outline-none transition focus:ring-4 ${className}`}
        style={{
          backgroundColor: "var(--input-bg)",
          borderColor: "var(--input-border)",
          color: "var(--fg)",
        }}
        {...props}
      />
    </label>
  );
}

export default Input;
