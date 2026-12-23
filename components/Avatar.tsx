import { orgColor, orgInitial, orgName } from "@/lib/orgs";

export function Avatar({ org, size = 24, decorative = false }: { org: string; size?: number; decorative?: boolean }) {
  const name = orgName(org);
  const color = orgColor(org);
  return (
    <span
      className="av"
      aria-hidden={decorative ? true : undefined}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.42)),
        background: `color-mix(in srgb, ${color} 24%, var(--card))`,
        borderColor: `color-mix(in srgb, ${color} 62%, var(--line))`,
      }}
    >
      <span aria-hidden="true">{orgInitial(org)}</span>
      {decorative ? null : <span className="sr-only">{name}</span>}
    </span>
  );
}

export function OpenTag({ open, showClosed = false }: { open: boolean; showClosed?: boolean }) {
  if (open) return <span className="tag-open" title="Open weights: you can download and run it">OPEN</span>;
  return showClosed ? <span className="tag-closed" title="Closed: available through an API or app only">CLOSED</span> : null;
}

export function VariantChip({ v }: { v: string | null | undefined }) {
  if (!v) return null;
  return (
    <span className="chip vchip" title={`${v}: reasoning setting or version, as listed by the source`}>
      {v}
    </span>
  );
}
