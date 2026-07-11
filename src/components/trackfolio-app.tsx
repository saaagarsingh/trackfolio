"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CollisionDetection,
  DndContext,
  DragOverlay,
  DragEndEvent,
  DragStartEvent,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import * as Dialog from "@radix-ui/react-dialog";
import {
  APPLY_TYPE_OPTIONS,
  ApplicationRecord,
  ApplyType,
  SOURCE_OPTIONS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_ORDER,
  Source,
} from "@/lib/client-constants";
import { formatDistanceToNowStrict } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  FunnelChart,
  Funnel,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import clsx from "clsx";
import { SignOutButton } from "@/components/sign-out-button";

const FINAL_STATUSES = ["OFFER", "REJECTED", "WITHDRAWN", "GHOSTED"];

type TabKey = "board" | "table" | "analytics";

type DraftApplication = {
  company: string;
  role: string;
  jobUrl: string;
  source: Source;
  applyType: ApplyType;
  resumeVariant: string;
  notes: string;
};

function getAgeColor(app: ApplicationRecord) {
  const basis = app.lastContactAt
    ? new Date(app.lastContactAt)
    : new Date(app.appliedAt);
  const days = Math.floor(
    (Date.now() - basis.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (days > 21) return "text-red-600";
  if (days > 10) return "text-amber-600";
  return "text-slate-500";
}

function SortableCard({
  app,
  onConfirm,
}: {
  app: ApplicationRecord;
  onConfirm: (id: string, status: "REJECTED" | "GHOSTED") => void;
}) {
  const isLocked = app.status === "REJECTED" || app.status === "GHOSTED";

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: app.id,
    data: { status: app.status },
    disabled: isLocked,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition ?? "transform 160ms ease",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ApplicationCard
        app={app}
        onConfirm={onConfirm}
        isDragging={isDragging}
        isLocked={isLocked}
      />
    </div>
  );
}

function ApplicationCard({
  app,
  onConfirm,
  isDragging = false,
  isLocked = false,
}: {
  app: ApplicationRecord;
  onConfirm: (id: string, status: "REJECTED" | "GHOSTED") => void;
  isDragging?: boolean;
  isLocked?: boolean;
}) {
  return (
    <div
      className={clsx(
        "touch-none rounded-xl border bg-white p-3 shadow-sm transition-[transform,box-shadow,opacity] duration-150 ease-out",
        isLocked
          ? "cursor-not-allowed opacity-55"
          : "cursor-grab opacity-100 active:cursor-grabbing",
        isDragging && "opacity-30 shadow-lg ring-2 ring-slate-300",
      )}
    >
      <p className="text-sm font-semibold text-slate-900">{app.company}</p>
      <p className="text-xs text-slate-500">{app.role}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">
          {app.source}
        </span>
        {app.resumeVariant && (
          <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700">
            {app.resumeVariant}
          </span>
        )}
        <span className={clsx("ml-auto", getAgeColor(app))}>
          {formatDistanceToNowStrict(new Date(app.appliedAt), {
            addSuffix: true,
          })}
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        {app.jobUrl ? (
          <a
            href={app.jobUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-blue-600 hover:underline"
          >
            Open job
          </a>
        ) : (
          <span className="text-xs text-slate-400">No URL</span>
        )}
        {(app.status === "REJECTED" || app.status === "GHOSTED") && (
          <button
            type="button"
            className="text-xs text-slate-500 hover:text-slate-700"
            onClick={() =>
              onConfirm(app.id, app.status as "REJECTED" | "GHOSTED")
            }
          >
            confirm
          </button>
        )}
      </div>
    </div>
  );
}

function Column({
  status,
  items,
  onConfirm,
  className,
}: {
  status: (typeof STATUS_ORDER)[number];
  items: ApplicationRecord[];
  onConfirm: (id: string, status: "REJECTED" | "GHOSTED") => void;
  className?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      className={clsx(
        "flex min-h-[320px] flex-col rounded-2xl border bg-white/90 p-3",
        className,
        isOver ? "border-slate-400" : "border-slate-200",
      )}
    >
      <header className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
        <h3
          className="text-sm font-semibold"
          style={{ color: STATUS_COLORS[status] }}
        >
          {STATUS_LABELS[status]}
        </h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
          {items.length}
        </span>
      </header>
      <SortableContext
        items={items.map((a) => a.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="min-h-[80px] flex-1 space-y-2">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
              No applications here yet
            </div>
          ) : (
            items.map((app) => (
              <SortableCard key={app.id} app={app} onConfirm={onConfirm} />
            ))
          )}
        </div>
      </SortableContext>
    </section>
  );
}

export function TrackfolioApp() {
  const [tab, setTab] = useState<TabKey>("board");
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [applyTypeFilter, setApplyTypeFilter] = useState<string>("");
  const [staleOnly, setStaleOnly] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [pendingConfirm, setPendingConfirm] = useState<{
    id: string;
    status: "REJECTED" | "GHOSTED";
    previousStatus: (typeof STATUS_ORDER)[number];
  } | null>(null);
  const [openAdd, setOpenAdd] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [analytics, setAnalytics] = useState<{
    funnel: Array<{ status: string; count: number }>;
    bySource: Array<{ source: string; total: number; responseRate: number }>;
    byVariant: Array<{
      resumeVariant: string;
      total: number;
      responseRate: number;
    }>;
    stale: ApplicationRecord[];
  }>({ funnel: [], bySource: [], byVariant: [], stale: [] });

  const [draft, setDraft] = useState<DraftApplication>({
    company: "",
    role: "",
    jobUrl: "",
    source: "LINKEDIN",
    applyType: "COLD",
    resumeVariant: "",
    notes: "",
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 120,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const collisionDetectionStrategy: CollisionDetection = (args) => {
    const pointerIntersections = pointerWithin(args);
    if (pointerIntersections.length > 0) {
      return pointerIntersections;
    }
    return closestCorners(args);
  };

  async function loadApplications() {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (sourceFilter) params.set("source", sourceFilter);
    if (applyTypeFilter) params.set("applyType", applyTypeFilter);
    const res = await fetch(`/api/applications?${params.toString()}`);
    if (!res.ok) return;
    const data = await res.json();

    if (staleOnly) {
      const staleRes = await fetch("/api/analytics/stale");
      const staleData = staleRes.ok ? await staleRes.json() : [];
      const staleIds = new Set(staleData.map((x: ApplicationRecord) => x.id));
      setApplications(
        data.filter((x: ApplicationRecord) => staleIds.has(x.id)),
      );
      return;
    }

    setApplications(data);
  }

  async function loadAnalytics() {
    const [funnelRes, bySourceRes, byVariantRes, staleRes] = await Promise.all([
      fetch("/api/analytics/funnel"),
      fetch("/api/analytics/by-source"),
      fetch("/api/analytics/by-variant"),
      fetch("/api/analytics/stale"),
    ]);

    if (!funnelRes.ok || !bySourceRes.ok || !byVariantRes.ok || !staleRes.ok)
      return;

    setAnalytics({
      funnel: await funnelRes.json(),
      bySource: await bySourceRes.json(),
      byVariant: await byVariantRes.json(),
      stale: await staleRes.json(),
    });
  }

  useEffect(() => {
    loadApplications();
  }, [query, sourceFilter, applyTypeFilter, staleOnly]);

  useEffect(() => {
    if (tab === "analytics") {
      loadAnalytics();
    }
  }, [tab, applications.length]);

  function groupedByStatus() {
    const map = new Map<string, ApplicationRecord[]>();
    for (const status of STATUS_ORDER) {
      map.set(status, []);
    }
    for (const app of applications) {
      if (!map.has(app.status)) continue;
      map.get(app.status)!.push(app);
    }
    for (const [key, value] of map) {
      map.set(
        key,
        [...value].sort(
          (a, b) =>
            new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
        ),
      );
    }
    return map;
  }

  async function commitStatusChange(
    id: string,
    nextStatus: (typeof STATUS_ORDER)[number],
    options?: {
      optimistic?: boolean;
      rollbackStatus?: (typeof STATUS_ORDER)[number];
    },
  ) {
    const optimistic = options?.optimistic ?? true;
    const previous = [...applications];
    if (optimistic) {
      setApplications((prev) =>
        prev.map((app) =>
          app.id === id ? { ...app, status: nextStatus } : app,
        ),
      );
    }

    const res = await fetch(`/api/applications/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });

    if (!res.ok) {
      if (options?.rollbackStatus) {
        setApplications((prev) =>
          prev.map((app) =>
            app.id === id ? { ...app, status: options.rollbackStatus! } : app,
          ),
        );
      } else {
        setApplications(previous);
      }
      setToast("Unable to update status");
      return;
    }

    setToast("Status updated");
    loadAnalytics();
  }

  async function onDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    setActiveDragId(null);
    if (!event.over) return;

    const app = applications.find((x) => x.id === activeId);
    if (!app) return;

    const overId = String(event.over.id);
    let targetStatus: (typeof STATUS_ORDER)[number] | null = null;

    if ((STATUS_ORDER as readonly string[]).includes(overId)) {
      targetStatus = overId as (typeof STATUS_ORDER)[number];
    } else {
      const overApp = applications.find((x) => x.id === overId);
      if (
        overApp &&
        (STATUS_ORDER as readonly string[]).includes(overApp.status)
      ) {
        targetStatus = overApp.status as (typeof STATUS_ORDER)[number];
      }
    }

    if (!targetStatus || app.status === targetStatus) {
      return;
    }

    if (targetStatus === "REJECTED" || targetStatus === "GHOSTED") {
      // Stage the move immediately so the drop feels successful, then confirm.
      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id ? { ...item, status: targetStatus } : item,
        ),
      );
      setPendingConfirm({
        id: app.id,
        status: targetStatus,
        previousStatus: app.status as (typeof STATUS_ORDER)[number],
      });
      return;
    }

    await commitStatusChange(app.id, targetStatus);
  }

  function onDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id);
    const app = applications.find((item) => item.id === activeId);
    if (!app) return;

    if (app.status === "REJECTED" || app.status === "GHOSTED") {
      setToast("Rejected/Ghosted applications are locked");
      return;
    }

    setActiveDragId(activeId);
  }

  function onDragCancel() {
    setActiveDragId(null);
  }

  async function createApplication() {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });

    if (!res.ok) {
      const body = await res.json();
      setToast(body.error ?? "Unable to create application");
      return;
    }

    const created = await res.json();
    setApplications((prev) => [created, ...prev]);
    setDraft({
      company: "",
      role: "",
      jobUrl: "",
      source: "LINKEDIN",
      applyType: "COLD",
      resumeVariant: "",
      notes: "",
    });
    setOpenAdd(false);
    setToast("Application added");
  }

  async function quickUpdateStatus(id: string, status: string) {
    if (!(STATUS_ORDER as readonly string[]).includes(status)) return;
    const current = applications.find((app) => app.id === id);
    if (!current) return;

    const next = status as (typeof STATUS_ORDER)[number];
    const isLocked =
      current.status === "REJECTED" || current.status === "GHOSTED";

    if (isLocked && current.status !== next) {
      setToast("Rejected/Ghosted applications are locked");
      return;
    }

    await commitStatusChange(id, next);
  }

  async function deleteApplication(id: string) {
    if (!window.confirm("Delete this application?")) return;
    const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setToast("Delete failed");
      return;
    }
    setApplications((prev) => prev.filter((x) => x.id !== id));
    setToast("Deleted");
  }

  const grouped = useMemo(groupedByStatus, [applications]);
  const activeDragApp = useMemo(
    () => applications.find((app) => app.id === activeDragId) ?? null,
    [applications, activeDragId],
  );

  const total = applications.length;
  const responses = applications.filter((a) => a.status !== "APPLIED").length;
  const interviews = applications.filter((a) =>
    ["PHONE_SCREEN", "ONSITE", "OFFER"].includes(a.status),
  ).length;
  const responseRate = total ? ((responses / total) * 100).toFixed(1) : "0.0";
  const interviewRate = total ? ((interviews / total) * 100).toFixed(1) : "0.0";

  const columnHelper = createColumnHelper<ApplicationRecord>();
  const columns = useMemo(
    () => [
      columnHelper.accessor("company", { header: "Company" }),
      columnHelper.accessor("role", { header: "Role" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const rowStatus = info.row.original.status;
          const isLocked = rowStatus === "REJECTED" || rowStatus === "GHOSTED";

          return (
            <div className="relative inline-flex items-center">
              <select
                value={rowStatus}
                onChange={(e) =>
                  quickUpdateStatus(info.row.original.id, e.target.value)
                }
                disabled={isLocked}
                className={clsx(
                  "appearance-none rounded-md border py-1 pl-2 pr-7 text-xs font-medium outline-none transition",
                  isLocked
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                    : "border-slate-300 bg-slate-50 text-slate-700 focus:border-slate-400 focus:bg-white",
                )}
              >
                {STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <span
                className={clsx(
                  "pointer-events-none absolute right-2 text-[10px]",
                  isLocked ? "text-slate-400" : "text-slate-500",
                )}
              >
                ▼
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("source", { header: "Source" }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: (info) => (
          <button
            onClick={() => deleteApplication(info.row.original.id)}
            className="text-xs text-red-600 hover:underline"
          >
            Delete
          </button>
        ),
      }),
    ],
    [applications],
  );

  const table = useReactTable({
    data: applications,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <div className="grid min-h-screen grid-cols-1 md:grid-cols-[220px_1fr]">
        <aside className="border-r border-slate-200 bg-white p-5">
          <h1 className="text-xl font-semibold text-slate-900">TrackFolio</h1>
          <p className="mt-1 text-sm text-slate-500">Job tracker</p>
          <nav className="mt-6 space-y-2">
            {(
              [
                ["board", "Board"],
                ["table", "Table"],
                ["analytics", "Analytics"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                className={clsx(
                  "w-full rounded-lg px-3 py-2 text-left text-sm",
                  tab === id
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-100",
                )}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="mt-6">
            <SignOutButton />
          </div>
        </aside>

        <main className="p-5">
          <header className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
            <input
              type="text"
              placeholder="Search company or role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Sources</option>
              {SOURCE_OPTIONS.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
            <select
              value={applyTypeFilter}
              onChange={(e) => setApplyTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Apply Types</option>
              {APPLY_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const nextState = !staleOnly;
                if (
                  nextState &&
                  !window.confirm(
                    "Show only stale applications (no update in 10+ days)?",
                  )
                ) {
                  return;
                }
                setStaleOnly(nextState);
              }}
              className={clsx(
                "rounded-lg px-3 py-2 text-sm",
                staleOnly
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-700",
              )}
            >
              Stale only
            </button>

            <Dialog.Root open={openAdd} onOpenChange={setOpenAdd}>
              <Dialog.Trigger asChild>
                <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                  Add Application
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/30" />
                <Dialog.Content className="fixed right-0 top-0 h-full w-full max-w-md translate-x-0 bg-white p-5 shadow-xl data-[state=open]:animate-[slideIn_.2s_ease-out]">
                  <Dialog.Title className="text-lg font-semibold text-slate-900">
                    Add Application
                  </Dialog.Title>
                  <div className="mt-4 space-y-3">
                    <input
                      placeholder="Company"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.company}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, company: e.target.value }))
                      }
                    />
                    <input
                      placeholder="Role"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.role}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, role: e.target.value }))
                      }
                    />
                    <input
                      placeholder="Job URL"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.jobUrl}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, jobUrl: e.target.value }))
                      }
                    />
                    <select
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.source}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          source: e.target.value as Source,
                        }))
                      }
                    >
                      {SOURCE_OPTIONS.map((source) => (
                        <option key={source} value={source}>
                          {source}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      {APPLY_TYPE_OPTIONS.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() =>
                            setDraft((d) => ({ ...d, applyType: type }))
                          }
                          className={clsx(
                            "rounded-lg border px-2 py-2 text-xs",
                            draft.applyType === type
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-300 text-slate-700",
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    <input
                      placeholder="Resume Variant"
                      list="resume-variants"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.resumeVariant}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          resumeVariant: e.target.value,
                        }))
                      }
                    />
                    <datalist id="resume-variants">
                      {[
                        ...new Set(
                          applications
                            .map((a) => a.resumeVariant)
                            .filter(Boolean),
                        ),
                      ].map((variant) => (
                        <option key={variant!} value={variant!} />
                      ))}
                    </datalist>
                    <textarea
                      placeholder="Notes"
                      className="h-28 w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={draft.notes}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, notes: e.target.value }))
                      }
                    />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 border-t border-slate-200 bg-white p-4">
                    <button
                      type="button"
                      onClick={createApplication}
                      className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Save Application
                    </button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </header>

          {toast && (
            <div className="mb-4 rounded-lg bg-slate-900 px-3 py-2 text-sm text-white">
              {toast}
            </div>
          )}

          {pendingConfirm && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
              <span>
                Mark this application as {STATUS_LABELS[pendingConfirm.status]}?
              </span>
              <div className="space-x-2">
                <button
                  className="rounded bg-white px-2 py-1"
                  onClick={() => {
                    setApplications((prev) =>
                      prev.map((app) =>
                        app.id === pendingConfirm.id
                          ? {
                              ...app,
                              status: pendingConfirm.previousStatus,
                            }
                          : app,
                      ),
                    );
                    setPendingConfirm(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="rounded bg-slate-900 px-2 py-1 text-white"
                  onClick={async () => {
                    await commitStatusChange(
                      pendingConfirm.id,
                      pendingConfirm.status,
                      {
                        optimistic: false,
                        rollbackStatus: pendingConfirm.previousStatus,
                      },
                    );
                    setPendingConfirm(null);
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          )}

          {tab === "board" && (
            <DndContext
              sensors={sensors}
              collisionDetection={collisionDetectionStrategy}
              onDragStart={onDragStart}
              onDragCancel={onDragCancel}
              onDragEnd={onDragEnd}
            >
              <div className="overflow-x-auto pb-2 lg:hidden">
                <div className="flex min-w-max gap-3">
                  {STATUS_ORDER.map((status) => (
                    <Column
                      key={status}
                      status={status}
                      className="w-[270px] shrink-0"
                      items={grouped.get(status) ?? []}
                      onConfirm={(id, nextStatus) =>
                        setPendingConfirm({
                          id,
                          status: nextStatus,
                          previousStatus: nextStatus,
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div className="hidden lg:grid lg:grid-cols-7 lg:gap-3">
                {STATUS_ORDER.map((status) => (
                  <Column
                    key={status}
                    status={status}
                    className="min-w-0"
                    items={grouped.get(status) ?? []}
                    onConfirm={(id, nextStatus) =>
                      setPendingConfirm({
                        id,
                        status: nextStatus,
                        previousStatus: nextStatus,
                      })
                    }
                  />
                ))}
              </div>
              <DragOverlay zIndex={9999}>
                {activeDragApp ? (
                  <div className="w-[260px] max-w-[70vw]">
                    <ApplicationCard
                      app={activeDragApp}
                      onConfirm={() => {
                        return;
                      }}
                    />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}

          {tab === "table" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  {table.getHeaderGroups().map((group) => (
                    <tr key={group.id}>
                      {group.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-3 py-2 text-left font-semibold text-slate-700"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-3 py-2 text-slate-700">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "analytics" && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-xs uppercase text-slate-500">
                    Total Applied
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {total}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-xs uppercase text-slate-500">
                    Response Rate
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {responseRate}%
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-xs uppercase text-slate-500">
                    Interview Rate
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">
                    {interviewRate}%
                  </p>
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <div className="h-72 rounded-2xl bg-white p-4 shadow-sm">
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Response Rate by Resume Variant
                  </p>
                  <ResponsiveContainer width="100%" height="90%">
                    <BarChart data={analytics.byVariant}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="resumeVariant" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="responseRate" fill="#2563EB" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-72 rounded-2xl bg-white p-4 shadow-sm">
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Response Rate by Source
                  </p>
                  <ResponsiveContainer width="100%" height="90%">
                    <BarChart data={analytics.bySource}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="source" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="responseRate" fill="#16A34A" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="h-72 rounded-2xl bg-white p-4 shadow-sm">
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  Funnel
                </p>
                <ResponsiveContainer width="100%" height="90%">
                  <FunnelChart>
                    <Tooltip />
                    <Funnel
                      dataKey="count"
                      data={analytics.funnel}
                      isAnimationActive
                      fill="#64748B"
                    >
                      <LabelList
                        position="right"
                        fill="#334155"
                        stroke="none"
                        dataKey="status"
                      />
                    </Funnel>
                  </FunnelChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  Stale Applications (10+ days)
                </p>
                <div className="space-y-2">
                  {analytics.stale.length === 0 && (
                    <p className="text-sm text-slate-500">
                      No stale applications
                    </p>
                  )}
                  {analytics.stale.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {item.company}
                        </p>
                        <p className="text-xs text-slate-500">{item.role}</p>
                      </div>
                      <button
                        className="rounded-lg bg-slate-900 px-3 py-1 text-xs text-white"
                        onClick={() => commitStatusChange(item.id, "GHOSTED")}
                      >
                        Mark Ghosted
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
