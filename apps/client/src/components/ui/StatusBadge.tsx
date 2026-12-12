type StatusBadgeProps = {
  label: string;
  tone?: "critical" | "warning" | "success" | "brand" | "neutral";
  pulse?: boolean;
};

const tones = {
  critical: "border-red-200 bg-red-50 text-red-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  brand: "border-[#f8d7dc] bg-[#fdf2f4] text-[#a61b35]",
  neutral: "border-slate-200 bg-slate-100 text-slate-700",
};

export function StatusBadge({
  label,
  tone = "neutral",
  pulse = false,
}: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-red-500 opacity-75" />
          <span className="relative h-2 w-2 rounded-full bg-red-600" />
        </span>
      )}
      {label}
    </span>
  );
}
