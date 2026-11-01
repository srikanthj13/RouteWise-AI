function Button({ children, className = "", ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-2xl px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
