import { apiRequest } from "@/lib/apiConfig";
import type { StaffMember, StaffRole } from "@/lib/bloodconnect";

export type CreateStaffData = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  hospitalId: string;
  role: string;
};

export type StaffStatusAction = "suspend" | "activate" | "inactivate";

export function listHospitalStaff(hospitalId: string) {
  return apiRequest<StaffMember[]>(`staff/hospital/${hospitalId}`);
}

export function createStaff(data: CreateStaffData) {
  return apiRequest<StaffMember>("staff/new", { method: "POST", body: data });
}

export function updateStaffStatus(id: string, action: StaffStatusAction) {
  return apiRequest<StaffMember>(`staff/status/${action}/${id}`, { method: "PUT" });
}

export function updateStaffRole(id: string, role: StaffRole) {
  const rolePath =
    role === "HOSPITAL_ADMIN"
      ? "admin"
      : role === "MEDICAL_VERIFIER"
        ? "verifier"
        : "coordinator";
  return apiRequest<StaffMember>(`staff/role/${rolePath}/${id}`, { method: "PATCH" });
}
