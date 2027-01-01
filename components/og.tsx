// Shared frame for the build-time social images. Inline styles only.
export const OG_SIZE = { width: 1200, height: 630 };

export function OgFrame({ children, kicker }: { children: React.ReactNode; kicker?: string }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", flexDirection: "column", background: "#f7f6f2", color: "#1a1916", padding: "56px 64px", fontFamily: "Georgia, serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <svg width="56" height="56" viewBox="0 0 64 64">
          <rect width="64" height="64" fill="#f7f6f2" />
          <circle cx="32" cy="32" r="20" fill="none" stroke="#1a1916" strokeWidth="3" />
          <path d="M32 16v32M16 32h32" stroke="#1a1916" strokeWidth="2" />
        </svg>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 400, letterSpacing: -1 }}>SIscope</div>
        {kicker && <div style={{ display: "flex", marginLeft: "auto", fontSize: 22, color: "#5c5850", fontWeight: 500 }}>{kicker}</div>}
      </div>
      {children}
    </div>
  );
}
