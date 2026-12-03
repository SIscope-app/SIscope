import Link from "next/link";

type HeaderProps = {
  as?: "h1" | "h2";
  id?: string;
  kicker?: string;
  title: string;
  sub?: React.ReactNode;
  href?: string;
  link?: string;
};

/** Title, one line of context, and an optional jump to the full page. */
export function SectionHeader({ as = "h2", id, kicker, title, sub, href, link = "See all" }: HeaderProps) {
  const Title = as;
  return (
    <div className="section-head">
      <div>
        {kicker ? <div className="eyebrow">{kicker}</div> : null}
        <Title className={as === "h1" ? "h1" : "h2"} id={id}>
          {title}
        </Title>
        {sub ? <p className="sub">{sub}</p> : null}
      </div>
      {href ? (
        <Link className="more" href={href}>
          {link}
        </Link>
      ) : null}
    </div>
  );
}

export function Section({ id, children, label }: { id?: string; children: React.ReactNode; label?: string }) {
  return (
    <section className="section wrap" id={id} aria-label={label}>
      {children}
    </section>
  );
}

export function Card({ children, className = "", pad = true }: { children: React.ReactNode; className?: string; pad?: boolean }) {
  return <div className={`card ${pad ? "card-pad" : ""} ${className}`.trim()}>{children}</div>;
}

export function StatBlock({ label, value, detail, hint }: { label: React.ReactNode; value: React.ReactNode; detail?: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="stat-block">
      <div className="stat-label">
        {label}
        {hint}
      </div>
      <div className="stat-value tnum">{value}</div>
      {detail ? <div className="stat-detail">{detail}</div> : null}
    </div>
  );
}
