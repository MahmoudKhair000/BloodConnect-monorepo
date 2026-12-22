import { Search, SlidersHorizontal } from "lucide-react";

type RecordPageProps = {
  title: string;
  subtitle: string;
  action: string;
  columns: string[];
  rows: Array<Array<string>>;
};

export function RecordPage({ title, subtitle, action, columns, rows }: RecordPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 className="text-xl font-extrabold tracking-tight">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>
        <button type="button" className="min-h-11 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white">{action}</button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <label className="flex h-10 w-full max-w-sm items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
            <Search className="h-4 w-4 text-slate-400" /><span className="text-xs text-slate-400">Search records</span>
          </label>
          <button type="button" aria-label="Filter records" className="ms-3 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500"><SlidersHorizontal className="h-4 w-4" /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-start">
            <thead><tr className="border-b border-slate-100 bg-[#f8f9ff]">{columns.map((column) => <th key={column} className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">{column}</th>)}</tr></thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={row.join("-")} className="border-b border-slate-100 last:border-0">
                  {row.map((cell, cellIndex) => <td key={`${rowIndex}-${cellIndex}`} className={`px-5 py-4 text-xs ${cellIndex === 0 ? "font-bold text-slate-900" : "text-slate-600"}`}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
