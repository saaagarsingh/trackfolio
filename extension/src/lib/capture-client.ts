import { CaptureFormData } from "../types";

type StoredAuth = {
  apiToken: string;
  email: string;
  baseUrl: string;
};

export async function getStoredAuth(): Promise<StoredAuth | null> {
  const value = await chrome.storage.local.get(["trackfolioAuth"]);
  return (value.trackfolioAuth as StoredAuth) ?? null;
}

export async function postCapture(data: CaptureFormData): Promise<void> {
  const auth = await getStoredAuth();

  if (!auth?.apiToken || !auth.baseUrl) {
    throw new Error("Sign in from extension popup first.");
  }

  const payload = {
    ...data,
    company: data.company.trim(),
    role: data.role.trim(),
    jobUrl: data.jobUrl?.trim() || undefined,
    resumeVariant: data.resumeVariant?.trim() || undefined,
    notes: data.notes?.trim() || undefined,
  };

  const res = await fetch(`${auth.baseUrl}/api/capture`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${auth.apiToken}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(body.error ?? "Save failed. Retry.");
  }
}
