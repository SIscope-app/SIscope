import { orgColor, orgInitial, orgName } from "@/lib/orgs";

/** Tiny monochrome letter mark. No trademarked logo files. */
export function LabMark({ org, size = 16, decorative = false }: { org: string; size?: number; decorative?: boolean }) {
  const name = orgName(org);
  return (
    <span
      className="lab-mark"
      aria-hidden={decorative ? true : undefined}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(8, Math.round(size * 0.58)),
        color: orgColor(org),
        borderColor: "color-mix(in srgb, currentColor 35%, var(--line))",
      }}
    >
      <span aria-hidden="true">{orgInitial(org)}</span>
      {decorative ? null : <span className="sr-only">{name}</span>}
    </span>
  );
}
