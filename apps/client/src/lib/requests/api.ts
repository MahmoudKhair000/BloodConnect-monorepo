import { apiRequest } from "@/lib/apiConfig";
import type {
  BloodRequest,
  BloodRequestStatus,
  BloodComponent,
  Donation,
} from "@/lib/bloodconnect";

export type CreateBloodRequestData = {
  patientName: string;
  bloodGroup: string;
  component: BloodComponent;
  units: number;
  hospitalId: string;
  requiredBy: string | null;
};

export type UpdateBloodRequestData = Omit<CreateBloodRequestData, "hospitalId">;

export function listBloodRequests() {
  return apiRequest<BloodRequest[]>("requests");
}

export function createBloodRequest(data: CreateBloodRequestData) {
  return apiRequest<BloodRequest>("requests/new", { method: "POST", body: data });
}

export function updateBloodRequest(id: string, data: UpdateBloodRequestData) {
  return apiRequest<BloodRequest>(`requests/edit/${id}`, { method: "PATCH", body: data });
}

export function updateBloodRequestStatus(id: string, status: BloodRequestStatus) {
  return apiRequest<BloodRequest>(`requests/${id}/${status}`, { method: "PATCH" });
}

export function acceptBloodRequest(requestId: string) {
  return apiRequest<Donation>(`requests/${requestId}/accept`, {
    method: "POST",
  });
}
