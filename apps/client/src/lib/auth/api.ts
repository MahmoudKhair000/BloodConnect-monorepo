import { apiRequest } from "@/lib/apiConfig";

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

export type AuthResponse = {
  token?: string;
  user?: Record<string, unknown>;
};

export function registerDonor(data: DonorRegistration) {
  return apiRequest<unknown>("donors/new", { method: "POST", body: data });
}

export function loginDonor(data: Credentials) {
  return apiRequest<AuthResponse>("donors/login", { method: "POST", body: data });
}

export function loginStaff(data: Credentials) {
  return apiRequest<AuthResponse>("staff/login", { method: "POST", body: data });
}
