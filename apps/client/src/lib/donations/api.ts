import { apiRequest } from "@/lib/apiConfig";
import type { BloodComponent, Donation, DonationStatus } from "@/lib/bloodconnect";

export type CreateDonationData = {
  donorId: string;
  requestId: string | null;
  component: BloodComponent;
  units: number;
  expiresAt: string;
};

export type UpdateDonationData = {
  component?: string;
  units?: number;
  expiresAt: string | null;
};

export function listDonations() {
  return apiRequest<Donation[]>("donations");
}

export function createDonation(data: CreateDonationData) {
  return apiRequest<Donation>("donations/new", { method: "POST", body: data });
}

export function updateDonation(id: string, data: UpdateDonationData) {
  return apiRequest<Donation>(`donations/edit/${id}`, { method: "POST", body: data });
}

export function updateDonationStatus(id: string, status: DonationStatus) {
  return apiRequest<Donation>(`donations/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}
