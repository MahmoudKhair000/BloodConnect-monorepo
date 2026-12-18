import { apiRequest } from "@/lib/apiConfig";
import type { BloodGroup, Donor, VerificationStatus } from "@/lib/bloodconnect";

export type UpdateDonorData = {
  firstName: string;
  lastName: string;
  contactPhone: string;
  /** Omit once the donor is VERIFIED: the API refuses to change a verified group. */
  bloodGroup?: string | null;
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

export type DonorStatusChange = {
  donor: Donor;
  cancelledDonations: number;
};

/** The signed-in donor deactivates their own account. */
export function deactivateOwnDonorAccount(id: string) {
  return apiRequest<DonorStatusChange>(`donors/${id}/deactivate`, { method: "PATCH" });
}

/**
 * A hospital admin suspends a donor (DELETE /donors/:id). The donor can no
 * longer sign in, and their scheduled donations are cancelled.
 */
export function suspendDonor(id: string) {
  return apiRequest<DonorStatusChange>(`donors/${id}`, { method: "DELETE" });
}

/** Staff reactivate a donor (a suspended donor needs a hospital admin). */
export function reactivateDonor(id: string) {
  return apiRequest<Donor>(`donors/${id}/reactivate`, { method: "PATCH" });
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
