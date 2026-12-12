export function BloodGroupPill({
  bloodType,
  label,
  highlight = false,
  size = "md",
}: {
  bloodType: string;
  label?: string;
  highlight?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-14 w-14 text-base",
  };

  return (
    <span
      className={`inline-flex shrink-0 flex-col items-center justify-center rounded-xl border font-bold ${sizes[size]} ${
        highlight
          ? "border-[#871429] bg-[#a61b35] text-white shadow-sm"
          : "border-[#fee2e2] bg-[#fef2f2] text-[#a61b35]"
      }`}
      title={label ? `${bloodType} - ${label}` : bloodType}
    >
      <span>{bloodType}</span>
      {label && size !== "sm" && (
        <span className="mt-0.5 max-w-[48px] truncate text-[8px] font-semibold uppercase tracking-wider opacity-90">
          {label}
        </span>
      )}
    </span>
  );
}
