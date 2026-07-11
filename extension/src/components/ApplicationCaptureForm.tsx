import React, { useMemo, useState } from "react";
import {
  APPLY_TYPE_VALUES,
  ApplyType,
  CaptureFormData,
  CaptureInitialValues,
  SOURCE_VALUES,
  Source,
} from "../types";

type ApplicationCaptureFormProps = {
  initialValues: CaptureInitialValues;
  onSubmit: (data: CaptureFormData) => Promise<void>;
  onCancel: () => void;
};

const SOURCE_LABELS: Record<Source, string> = {
  LINKEDIN: "LinkedIn",
  NAUKRI: "Naukri",
  INDEED: "Indeed",
  COMPANY_SITE: "Company Site",
  REFERRAL: "Referral",
  OTHER: "Other",
};

const APPLY_TYPE_LABELS: Record<ApplyType, string> = {
  COLD: "Cold",
  REFERRAL: "Referral",
  TARGETED: "Targeted",
};

export function ApplicationCaptureForm({
  initialValues,
  onSubmit,
  onCancel,
}: ApplicationCaptureFormProps) {
  const [company, setCompany] = useState(initialValues.company ?? "");
  const [role, setRole] = useState(initialValues.role ?? "");
  const [jobUrl, setJobUrl] = useState(initialValues.jobUrl ?? "");
  const [source, setSource] = useState<Source>(initialValues.source ?? "OTHER");
  const [applyType, setApplyType] = useState<ApplyType | "">(
    initialValues.applyType ?? "",
  );
  const [resumeVariant, setResumeVariant] = useState(
    initialValues.resumeVariant ?? "",
  );
  const [notes, setNotes] = useState(initialValues.notes ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const canSave = useMemo(() => {
    return company.trim().length > 0 && role.trim().length > 0;
  }, [company, role]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave || !applyType) {
      setError("Please enter company, role, and apply type.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      await onSubmit({
        company: company.trim(),
        role: role.trim(),
        jobUrl: jobUrl.trim() || undefined,
        source,
        applyType,
        resumeVariant: resumeVariant.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save application.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="tf-form">
      <label className="tf-label">
        Company
        <input
          className="tf-input"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          required
        />
      </label>

      <label className="tf-label">
        Role
        <input
          className="tf-input"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        />
      </label>

      <label className="tf-label">
        Job URL
        <input
          className="tf-input"
          value={jobUrl}
          onChange={(e) => setJobUrl(e.target.value)}
        />
      </label>

      <label className="tf-label">
        Source
        <select
          className="tf-input"
          value={source}
          onChange={(e) => setSource(e.target.value as Source)}
        >
          {SOURCE_VALUES.map((value) => (
            <option value={value} key={value}>
              {SOURCE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <div className="tf-label">
        <span>Apply Type</span>
        <div className="tf-segmented">
          {APPLY_TYPE_VALUES.map((value) => (
            <button
              type="button"
              key={value}
              className={`tf-segment ${applyType === value ? "is-active" : ""}`}
              onClick={() => setApplyType(value)}
            >
              {APPLY_TYPE_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <label className="tf-label">
        Resume Variant
        <input
          className="tf-input"
          list="tf-resume-variant-options"
          value={resumeVariant}
          onChange={(e) => setResumeVariant(e.target.value)}
        />
        <datalist id="tf-resume-variant-options">
          {initialValues.resumeVariant ? (
            <option value={initialValues.resumeVariant} />
          ) : null}
        </datalist>
      </label>

      <label className="tf-label">
        Notes
        <textarea
          className="tf-input tf-textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>

      {error ? <p className="tf-error">{error}</p> : null}

      <div className="tf-actions">
        <button
          type="button"
          className="tf-button tf-button-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="tf-button"
          disabled={!canSave || isSaving}
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}
