"use client";

import type { BloodRequest } from "@/lib/bloodconnect";
import { useI18n } from "@/components/shared/LanguageProvider";

export function BloodRequestTable({
  requests,
  emptyMessage,
  hidePatientName = false,
}: {
  requests: BloodRequest[];
  emptyMessage: string;
  hidePatientName?: boolean;
}) {
  const { t, bloodGroup, enumLabel, dateTime } = useI18n();

  if (!requests.length) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{emptyMessage}</div>;
  }

  const columns = [
    hidePatientName ? t("Request") : t("Patient"),
    t("Blood group"),
    t("Units"),
    t("Required by"),
    t("Status"),
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-start">
          <thead><tr className="border-b border-slate-100 bg-[#f8f9ff]">{columns.map((item) => <th key={item} className="px-5 py-3 text-start text-[11px] font-bold uppercase tracking-wider text-slate-500">{item}</th>)}</tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-b border-slate-100 last:border-0">
                <td className="px-5 py-4 text-xs font-bold text-slate-900">{hidePatientName ? t("Request {id}", { id: request.id.slice(0, 8) }) : request.patientName}</td>
                <td className="px-5 py-4 text-xs font-semibold text-slate-700">{bloodGroup(request.bloodGroup)}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{request.units}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{request.requiredBy ? dateTime(request.requiredBy) : t("No deadline")}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{enumLabel(request.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
