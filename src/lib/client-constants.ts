export const STATUS_ORDER = [
  "APPLIED",
  "OA_ASSESSMENT",
  "PHONE_SCREEN",
  "ONSITE",
  "OFFER",
  "REJECTED",
  "GHOSTED",
] as const;

export const STATUS_LABELS: Record<(typeof STATUS_ORDER)[number], string> = {
  APPLIED: "Applied",
  OA_ASSESSMENT: "OA/Assessment",
  PHONE_SCREEN: "Phone Screen",
  ONSITE: "Onsite",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
};

export const SOURCE_OPTIONS = [
  "LINKEDIN",
  "NAUKRI",
  "INDEED",
  "COMPANY_SITE",
  "REFERRAL",
  "OTHER",
] as const;
export const APPLY_TYPE_OPTIONS = ["COLD", "REFERRAL", "TARGETED"] as const;

export type Status = (typeof STATUS_ORDER)[number] | "WITHDRAWN";
export type Source = (typeof SOURCE_OPTIONS)[number];
export type ApplyType = (typeof APPLY_TYPE_OPTIONS)[number];

export interface ApplicationRecord {
  id: string;
  company: string;
  role: string;
  jobUrl?: string | null;
  source: Source;
  applyType: ApplyType;
  resumeVariant?: string | null;
  status: Status;
  appliedAt: string;
  lastContactAt?: string | null;
  notes?: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export const STATUS_COLORS: Record<(typeof STATUS_ORDER)[number], string> = {
  APPLIED: "#64748B",
  OA_ASSESSMENT: "#D97706",
  PHONE_SCREEN: "#2563EB",
  ONSITE: "#7C3AED",
  OFFER: "#16A34A",
  REJECTED: "#DC2626",
  GHOSTED: "#9CA3AF",
};
