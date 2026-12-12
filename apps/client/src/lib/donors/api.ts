import { apiRequest } from "@/lib/apiConfig";
import type { BloodGroup, Donor, VerificationStatus } from "@/lib/bloodconnect";

export type UpdateDonorData = {
  firstName: string;
  lastName: string;
  contactPhone: string;
  bloodGroup: string | null;
};

export function listDonors() {
  return apiRequest<Donor[]>("donors");
}

export function getDonor(id: string) {
  return apiRequest<Donor>(`donors/${id}`);
}

export function updateDonor(id: string, data: UpdateDonorData) {
  return apiRequest<Donor>(`donors/edit/${id}`, { method: "POST", body: data });
}

export function updateDonorVerificationStatus(
  id: string,
  status: Extract<VerificationStatus, "VERIFIED" | "REJECTED">,
  bloodGroup?: BloodGroup | null,
) {
  return apiRequest<Donor>(`donors/${id}/verification-status`, {
    method: "PATCH",
    body: {
      status,
      ...(bloodGroup !== undefined ? { bloodGroup } : {}),
    },
  });
}
