import { formatBloodGroup, formatEnumLabel, type BloodRequest } from "@/lib/bloodconnect";

export function BloodRequestTable({
  requests,
  emptyMessage,
  hidePatientName = false,
}: {
  requests: BloodRequest[];
  emptyMessage: string;
  hidePatientName?: boolean;
}) {
  if (!requests.length) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{emptyMessage}</div>;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead><tr className="border-b border-slate-100 bg-[#f8f9ff]">{[hidePatientName ? "Request" : "Patient", "Blood group", "Units", "Required by", "Status"].map((item) => <th key={item} className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">{item}</th>)}</tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-b border-slate-100 last:border-0">
                <td className="px-5 py-4 text-xs font-bold text-slate-900">{hidePatientName ? `Request ${request.id.slice(0, 8)}` : request.patientName}</td>
                <td className="px-5 py-4 text-xs font-semibold text-slate-700">{formatBloodGroup(request.bloodGroup)}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{request.units}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{request.requiredBy ? new Date(request.requiredBy).toLocaleString() : "No deadline"}</td>
                <td className="px-5 py-4 text-xs text-slate-600">{formatEnumLabel(request.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
