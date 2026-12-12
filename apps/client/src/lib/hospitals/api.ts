import { apiRequest } from "@/lib/apiConfig";
import type { Hospital, HospitalInventory } from "@/lib/bloodconnect";

export type UpdateHospitalData = Pick<Hospital, "name" | "city" | "contactPhone">;

export type AdjustInventoryData = {
  bloodGroup: string;
  component: string;
  units: number;
  operation: string;
};

export function getHospital(id: string) {
  return apiRequest<Hospital>(`hospitals/${id}`);
}

export function updateHospital(id: string, data: UpdateHospitalData) {
  return apiRequest<Hospital>(`hospitals/edit/${id}`, { method: "POST", body: data });
}

export function getHospitalInventory(id: string) {
  return apiRequest<HospitalInventory>(`hospitals/${id}/inventory`);
}

export function adjustHospitalInventory(id: string, data: AdjustInventoryData) {
  return apiRequest<unknown>(`hospitals/${id}/inventory/adjust`, {
    method: "POST",
    body: data,
  });
}
