import { ApplyType, Source, Status } from "@prisma/client";

export const STATUS_ORDER: Status[] = [
  "APPLIED",
  "OA_ASSESSMENT",
  "PHONE_SCREEN",
  "ONSITE",
  "OFFER",
  "REJECTED",
  "GHOSTED",
];

export const SOURCE_OPTIONS: Source[] = [
  "LINKEDIN",
  "NAUKRI",
  "INDEED",
  "COMPANY_SITE",
  "REFERRAL",
  "OTHER",
];

export const APPLY_TYPE_OPTIONS: ApplyType[] = ["COLD", "REFERRAL", "TARGETED"];

export const TERMINAL_STATUSES: Status[] = ["OFFER", "REJECTED", "WITHDRAWN", "GHOSTED"];

export const STATUS_LABELS: Record<Status, string> = {
  APPLIED: "Applied",
  OA_ASSESSMENT: "OA/Assessment",
  PHONE_SCREEN: "Phone Screen",
  ONSITE: "Onsite",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
  WITHDRAWN: "Withdrawn",
};
