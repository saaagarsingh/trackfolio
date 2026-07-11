export const SOURCE_VALUES = [
  "LINKEDIN",
  "NAUKRI",
  "INDEED",
  "COMPANY_SITE",
  "REFERRAL",
  "OTHER",
] as const;

export const APPLY_TYPE_VALUES = ["COLD", "REFERRAL", "TARGETED"] as const;

export type Source = (typeof SOURCE_VALUES)[number];
export type ApplyType = (typeof APPLY_TYPE_VALUES)[number];

export type CaptureFormData = {
  company: string;
  role: string;
  jobUrl?: string;
  source: Source;
  applyType: ApplyType;
  resumeVariant?: string;
  notes?: string;
};

export type CaptureInitialValues = Partial<{
  company: string;
  role: string;
  jobUrl: string;
  source: Source;
  applyType: ApplyType;
  resumeVariant: string;
  notes: string;
}>;
