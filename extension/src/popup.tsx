import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ApplicationCaptureForm } from "./components/ApplicationCaptureForm";
import { getStoredAuth, postCapture } from "./lib/capture-client";

type StoredAuth = {
  apiToken: string;
  email: string;
  baseUrl: string;
};

function PopupApp() {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [baseUrl, setBaseUrl] = useState("http://localhost:3000");
  const [status, setStatus] = useState("");
  const [showManualForm, setShowManualForm] = useState(false);

  async function refreshAuth() {
    const value = await getStoredAuth();
    setAuth(value);
  }

  useEffect(() => {
    void refreshAuth();
  }, []);

  async function login() {
    setStatus("Signing in...");

    if (!baseUrl.trim() || !email.trim() || !password) {
      setStatus("All fields are required.");
      return;
    }

    const normalizedBaseUrl = baseUrl.trim().replace(/\/$/, "");
    const res = await fetch(`${normalizedBaseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      setStatus(body.error ?? "Sign-in failed.");
      return;
    }

    await chrome.storage.local.set({
      trackfolioAuth: {
        email: body.email,
        apiToken: body.apiToken,
        baseUrl: normalizedBaseUrl,
      },
    });

    setStatus("Signed in.");
    await refreshAuth();
  }

  async function logout() {
    await chrome.storage.local.remove(["trackfolioAuth"]);
    setShowManualForm(false);
    setStatus("Signed out.");
    await refreshAuth();
  }

  async function submitManual(data: Parameters<typeof postCapture>[0]) {
    await postCapture(data);
    setStatus("Application saved.");
    setShowManualForm(false);
  }

  return (
    <>
      <style>{`
        body {
          margin: 0;
          min-width: 340px;
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif;
          background: #fafaf9;
          color: #0f172a;
        }
        .card {
          margin: 12px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
          padding: 12px;
        }
        .title { margin: 0; font-size: 16px; }
        .muted { color: #64748b; font-size: 12px; margin: 6px 0 10px; }
        .status { margin: 8px 0 0; font-size: 12px; color: #334155; }
        .field, .btn {
          width: 100%;
          margin-top: 8px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          padding: 8px;
          box-sizing: border-box;
          font-size: 13px;
        }
        .btn {
          background: #0f172a;
          color: white;
          border: none;
          cursor: pointer;
        }
        .btn.secondary {
          background: #f1f5f9;
          color: #0f172a;
          border: 1px solid #cbd5e1;
        }
        .tf-form { margin-top: 8px; }
        .tf-label { display: block; font-size: 12px; margin: 8px 0; color: #334155; }
        .tf-input {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 8px;
          margin-top: 4px;
          box-sizing: border-box;
          font-size: 13px;
          background: #fff;
        }
        .tf-textarea { min-height: 72px; resize: vertical; }
        .tf-segmented { margin-top: 6px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
        .tf-segment {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          background: #fff;
          color: #0f172a;
          font-size: 12px;
          padding: 7px 6px;
          cursor: pointer;
        }
        .tf-segment.is-active { background: #0f172a; border-color: #0f172a; color: #fff; }
        .tf-actions { margin-top: 8px; display: flex; gap: 8px; }
        .tf-button {
          flex: 1;
          border-radius: 8px;
          border: 0;
          background: #0f172a;
          color: #fff;
          padding: 8px;
          cursor: pointer;
          font-size: 13px;
        }
        .tf-button[disabled] { opacity: 0.6; cursor: not-allowed; }
        .tf-button-secondary {
          background: #f1f5f9;
          color: #0f172a;
          border: 1px solid #cbd5e1;
        }
        .tf-error { margin: 6px 0 0; font-size: 12px; color: #b91c1c; }
      `}</style>

      <div className="card">
        <h3 className="title">TrackFolio</h3>

        {!auth ? (
          <>
            <p className="muted">Sign in to enable job capture.</p>
            <input
              className="field"
              placeholder="API Base URL (http://localhost:3000)"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
            />
            <input
              className="field"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="field"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="btn" onClick={login}>
              Sign in
            </button>
          </>
        ) : (
          <>
            <p className="muted">Signed in as {auth.email}</p>
            {!showManualForm ? (
              <>
                <button className="btn" onClick={() => setShowManualForm(true)}>
                  Add Application Manually
                </button>
                <button className="btn secondary" onClick={logout}>
                  Sign out
                </button>
              </>
            ) : (
              <ApplicationCaptureForm
                initialValues={{}}
                onSubmit={submitManual}
                onCancel={() => setShowManualForm(false)}
              />
            )}
          </>
        )}

        {status ? <p className="status">{status}</p> : null}
      </div>
    </>
  );
}

const rootElement = document.getElementById("popup-root");
if (rootElement) {
  createRoot(rootElement).render(<PopupApp />);
}
