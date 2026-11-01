import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer
      className="transition-colors duration-300 backdrop-blur-md bg-white/20 dark:bg-black/20"
      style={{
        borderTop: "1px solid var(--border)",
      }}
    >
      <div
        className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs lg:flex-row lg:items-center lg:justify-between lg:px-8"
        style={{ color: "var(--muted)" }}
      >
        <div className="space-y-1">
          <p className="font-extrabold text-sm" style={{ color: "var(--fg)" }}>RouteWise AI</p>
          <p>Smart travel decision engine &bull; Compares routes across Indian transit networks.</p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
          <Link to="/" className="hover:text-black dark:hover:text-white transition">Home</Link>
          <Link to="/booking" className="hover:text-black dark:hover:text-white transition">Booking</Link>
          <Link to="/saved-trips" className="hover:text-black dark:hover:text-white transition">Saved Trips</Link>
          <Link to="/about" className="hover:text-black dark:hover:text-white transition">About</Link>
          <Link to="/privacy" className="hover:text-black dark:hover:text-white transition">Privacy Policy</Link>
          <Link to="/account" className="hover:text-black dark:hover:text-white transition">Account</Link>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
