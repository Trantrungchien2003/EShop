import type { Role } from "@/lib/auth/roles";

export type StaffAccount = {
  id: number;
  email: string;
  role: Role;
  isLocked: boolean;
  lockedUntil: string | null;
  isCurrentUser: boolean;
};

export type CreatedStaffAccount = {
  id: number;
  email: string;
  password: string;
};

export type ResetPasswordResponse = {
  password: string;
};
