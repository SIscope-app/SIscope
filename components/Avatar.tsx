import { LabMark } from "./LabMark";

export function Avatar({ org, size = 24, decorative = false }: { org: string; size?: number; decorative?: boolean }) {
  return <LabMark org={org} size={size} decorative={decorative} />;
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
