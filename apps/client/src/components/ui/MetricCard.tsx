type MetricCardProps = {
  label: string;
  value: string;
  unit?: string;
  detail: string;
  tone?: "success" | "warning" | "neutral";
};

export function MetricCard({
  label,
  value,
  unit,
  detail,
  tone = "success",
}: MetricCardProps) {
  const dot = tone === "success" ? "bg-emerald-500" : tone === "warning" ? "bg-amber-500" : "bg-slate-400";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
      </div>
      <div className="my-2">
        <span className="text-xl font-bold tracking-tight text-slate-950">{value}</span>
        {unit && <span className="ml-1 text-xs font-medium text-slate-500">{unit}</span>}
      </div>
      <div className="text-[11px] font-medium text-slate-500">{detail}</div>
    </div>
  );
}
