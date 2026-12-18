import { apiRequest } from "@/lib/apiConfig";
import type { BloodGroup, StaffRole } from "@/lib/bloodconnect";

type Credentials = {
  email: string;
  password: string;
};

type DonorRegistration = Credentials & {
  firstName: string;
  lastName: string;
  contactPhone: string;
  bloodGroup: string | null;
};

/** Sign-in responses. The token never reaches the browser: the proxy keeps it in an httpOnly cookie. */
export type AuthResponse = {
  user?: Record<string, unknown>;
};

/** GET /me: the signed-in account, fresh from the database. */
export type CurrentAccount = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
} & (
  | { type: "donor"; bloodGroup: BloodGroup | null }
  | { type: "staffMember"; hospitalId: string; role: StaffRole }
);

export function getCurrentAccount() {
  return apiRequest<CurrentAccount>("me");
}

export function registerDonor(data: DonorRegistration) {
  return apiRequest<unknown>("donors/new", { method: "POST", body: data });
}

/** Reactivates a donor account the donor deactivated, and signs them in. */
export function reactivateOwnDonorAccount(data: Credentials) {
  return apiRequest<AuthResponse>("donors/reactivate", { method: "POST", body: data });
}

export function loginDonor(data: Credentials) {
  return apiRequest<AuthResponse>("donors/login", { method: "POST", body: data });
}

export function loginStaff(data: Credentials) {
  return apiRequest<AuthResponse>("staff/login", { method: "POST", body: data });
}
