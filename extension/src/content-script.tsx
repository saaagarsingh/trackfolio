import React, { useMemo, useState } from "react";
import { createRoot, Root } from "react-dom/client";
import { SITE_CONFIGS } from "./site-configs";
import { ConfirmationCard } from "./confirmation-card";
import { postCapture } from "./lib/capture-client";
import { CaptureInitialValues, Source } from "./types";

type ExtractResult = {
  values: CaptureInitialValues;
  confidence: boolean;
};

const HOST_TO_SOURCE: Record<string, Source> = {
  "linkedin.com": "LINKEDIN",
  "naukri.com": "NAUKRI",
  "indeed.com": "INDEED",
};

let observer: MutationObserver | null = null;
let debounceId: number | undefined;
let currentUrl = location.href;
let uiRoot: Root | null = null;

function hostRoot(hostname: string) {
  const parts = hostname.split(".");
  return parts.slice(-2).join(".");
}

function sourceFromHostname(): Source {
  const root = hostRoot(location.hostname);
  return HOST_TO_SOURCE[root] ?? "OTHER";
}

function textOf(selector: string): string {
  return (document.querySelector(selector)?.textContent ?? "").trim();
}

function parseJsonLdJobPosting(): Partial<CaptureInitialValues> {
  const scripts = Array.from(
    document.querySelectorAll("script[type='application/ld+json']"),
  );

  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent ?? "");
      const list = Array.isArray(parsed) ? parsed : [parsed];

      for (const item of list) {
        if (item?.["@type"] === "JobPosting") {
          return {
            role: item.title ?? "",
            company: item.hiringOrganization?.name ?? "",
            source: sourceFromHostname(),
            jobUrl: location.href,
          };
        }
      }
    } catch {
      continue;
    }
  }

  return {};
}

function parseOpenGraph(): Partial<CaptureInitialValues> {
  const title =
    (
      document.querySelector(
        "meta[property='og:title']",
      ) as HTMLMetaElement | null
    )?.content ?? "";
  const site =
    (
      document.querySelector(
        "meta[property='og:site_name']",
      ) as HTMLMetaElement | null
    )?.content ?? "";

  return {
    role: title.trim(),
    company: site.trim(),
    source: sourceFromHostname(),
    jobUrl: location.href,
  };
}

function parseSiteConfig(): Partial<CaptureInitialValues> {
  const root = hostRoot(location.hostname);
  const config = SITE_CONFIGS[root];

  if (!config) {
    return {};
  }

  return {
    role: textOf(config.role),
    company: textOf(config.company),
    source: sourceFromHostname(),
    jobUrl: location.href,
  };
}

async function withTimeout<T>(fn: () => T): Promise<T> {
  return await Promise.race([
    Promise.resolve().then(fn),
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("Extraction timeout")), 2000);
    }),
  ]);
}

async function extractJobData(): Promise<ExtractResult> {
  try {
    const tier1 = await withTimeout(parseJsonLdJobPosting);
    if (tier1.role || tier1.company) {
      return { values: tier1, confidence: true };
    }

    const tier2 = await withTimeout(parseOpenGraph);
    if (tier2.role || tier2.company) {
      return { values: tier2, confidence: true };
    }

    const tier3 = await withTimeout(parseSiteConfig);
    if (tier3.role || tier3.company) {
      return { values: tier3, confidence: true };
    }
  } catch {
    return { values: {}, confidence: false };
  }

  return { values: {}, confidence: false };
}

function ensureHost() {
  let host = document.getElementById("trackfolio-shadow-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "trackfolio-shadow-host";
    document.body.appendChild(host);
  }

  let shadow = (host as HTMLElement).shadowRoot;
  if (!shadow) {
    shadow = (host as HTMLElement).attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      .tf-pill {
        position: fixed;
        right: 16px;
        bottom: 16px;
        width: 160px;
        z-index: 2147483647;
        border: none;
        border-radius: 999px;
        background: #0f172a;
        color: white;
        padding: 10px 12px;
        font-size: 12px;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.25);
        cursor: pointer;
        transform: translateY(12px);
        opacity: 0;
        animation: tf-enter .2s ease forwards;
      }
      .tf-card {
        position: fixed;
        right: 16px;
        bottom: 64px;
        width: 320px;
        z-index: 2147483647;
        border-radius: 12px;
        padding: 12px;
        background: #fafaf9;
        border: 1px solid #e2e8f0;
        box-shadow: 0 16px 35px rgba(15, 23, 42, 0.18);
        font-family: ui-sans-serif, system-ui, -apple-system;
        color: #0f172a;
      }
      .tf-form { margin-top: 2px; }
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
      .tf-status-inline { margin: 8px 0 0; font-size: 12px; color: #334155; }
      @keyframes tf-enter { to { transform: translateY(0); opacity: 1; } }
    `;

    const mount = document.createElement("div");
    mount.id = "trackfolio-shadow-root";
    shadow.appendChild(style);
    shadow.appendChild(mount);
  }

  return shadow;
}

function ShadowCapture({
  initialValues,
}: {
  initialValues: CaptureInitialValues;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");

  const seededValues = useMemo(() => ({ ...initialValues }), [initialValues]);

  return (
    <>
      <button className="tf-pill" onClick={() => setOpen(true)}>
        Save to TrackFolio
      </button>
      {open ? (
        <div className="tf-card">
          <ConfirmationCard
            initialValues={seededValues}
            statusMessage={status}
            onCancel={() => {
              setStatus("");
              setOpen(false);
            }}
            onSubmit={async (data) => {
              await postCapture(data);
              setStatus("Saved successfully.");
              setTimeout(() => setOpen(false), 2000);
            }}
          />
        </div>
      ) : null}
    </>
  );
}

async function renderForCurrentPage() {
  const { values, confidence } = await extractJobData();
  const shadow = ensureHost();
  const mount = shadow.getElementById("trackfolio-shadow-root");

  if (!mount) {
    return;
  }

  if (!uiRoot) {
    uiRoot = createRoot(mount);
  }

  uiRoot.render(<ShadowCapture initialValues={values} />);

  if (confidence && observer) {
    observer.disconnect();
  }
}

function startObserver() {
  if (observer) {
    observer.disconnect();
  }

  observer = new MutationObserver(() => {
    if (debounceId) {
      clearTimeout(debounceId);
    }

    debounceId = window.setTimeout(() => {
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        void renderForCurrentPage();
      }
    }, 400);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

window.addEventListener("load", () => {
  void renderForCurrentPage();
  startObserver();
});
