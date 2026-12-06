export default function Logo({
  variant = "navy",
  compact = false,
}: {
  variant?: "navy" | "light";
  compact?: boolean;
}) {
  const light = variant === "light";
  const word = light ? "#FFFFFF" : "#0B1F3A";
  const sub = light ? "rgba(255,255,255,.72)" : "#5C6B7E";
  return (
    <div className={`brand-logo${compact ? " compact" : ""}`} aria-label="Fintech Core">
      <svg className="brand-mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={light ? "rgba(255,255,255,.12)" : "#0B1F3A"} />
        <path
          d="M10 23V9h13M10 16.2h10"
          fill="none"
          stroke={light ? "#F4E7C9" : "#C9A86C"}
          strokeWidth="2.3"
          strokeLinecap="square"
        />
      </svg>
      <span className="brand-text">
        <span className="brand-name" style={{ color: word }}>Fintech Core</span>
        {!compact && <span className="brand-sub" style={{ color: sub }}>Banca en línea</span>}
      </span>
    </div>
  );
}
