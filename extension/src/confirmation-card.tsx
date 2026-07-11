import React from "react";
import { ApplicationCaptureForm } from "./components/ApplicationCaptureForm";
import { CaptureFormData, CaptureInitialValues } from "./types";

type ConfirmationCardProps = {
  initialValues: CaptureInitialValues;
  onSubmit: (data: CaptureFormData) => Promise<void>;
  onCancel: () => void;
  statusMessage?: string;
};

export function ConfirmationCard({
  initialValues,
  onSubmit,
  onCancel,
  statusMessage,
}: ConfirmationCardProps) {
  return (
    <div className="tf-card-shell">
      <ApplicationCaptureForm
        initialValues={initialValues}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
      {statusMessage ? (
        <p className="tf-status-inline">{statusMessage}</p>
      ) : null}
    </div>
  );
}
