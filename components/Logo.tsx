export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <span className="logo-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.4" />
        <path d="M12 5.4v13.2M5.4 12h13.2" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="12" cy="12" r="2.1" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span>
        SIscope<span className="sr-only"> home</span>
      </span>
    </span>
  );
}
