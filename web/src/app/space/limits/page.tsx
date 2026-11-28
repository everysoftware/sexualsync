"use client";

import { translate as tr } from "@/lib/locale-string";

import { useLocale } from "@/lib/locale";

/**
 * Limits — boundaries (brief screen 12).
 *
 * Behavior:
 *  - GET /api/profile + /api/boundaries.
 *  - Grouped by type (Hard No / Talk First / Soft Limit / Yes With Conditions).
 *  - Add (POST), edit (PATCH), delete (DELETE) inline.
 *  - Owner attribution + "updated" timestamp.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import ScreenHeader from "@/components/ScreenHeader";
import { EmptyState, ErrorState, SkeletonList } from "@/components/States";
import {
  ApiUnauthorizedError,
  createBoundary,
  deleteBoundary,
  getBoundaries,
  updateBoundary,
} from "@/lib/api";
import { getProfileCached } from "@/lib/profile-cache";
import type {
  AuthInfo,
  Boundary,
  BoundaryType,
  Workspace,
} from "@/lib/types";
import { radioGroupKeyDown, radioTabIndex } from "@/lib/radio-group";
import "./limits.css";

// Common first limits, offered as one-tap starters on an empty composer.
const LIMIT_STARTERS = [
  "No marks where people can see",
  "Nothing filmed without asking",
  "Nothing when either of us is drunk",
  "No choking",
  "No anal",
  "No other people",
];

const TYPES: { value: BoundaryType; label: string; helper: string }[] = [
  { value: "Hard No",              label: "Hard No",              helper: "Blocking. Never sent." },
  { value: "Talk First",           label: "Talk First",           helper: "Warn before sending." },
  { value: "Soft Limit",           label: "Soft Limit",           helper: "Possible, but flag." },
  { value: "Yes With Conditions",  label: "Yes With Conditions",  helper: "Green light with notes." },
];
const TYPE_VALUES = TYPES.map((option) => option.value);

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "unauthorized" }
  | { kind: "no-workspace" }
  | { kind: "ready"; auth: AuthInfo; workspace: Workspace; boundaries: Boundary[] };

export default function LimitsPage() {
  const { t } = useLocale();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [composerOpen, setComposerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile = await getProfileCached();
        if (cancelled) return;
        if (!profile.activeWorkspace) {
          setState({ kind: "no-workspace" });
          return;
        }
        const boundariesRes = await getBoundaries(profile.activeWorkspace.id);
        if (cancelled) return;
        setState({
          kind: "ready",
          auth: profile.auth,
          workspace: profile.activeWorkspace,
          boundaries: boundariesRes.boundaries,
        });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiUnauthorizedError) {
          setState({ kind: "unauthorized" });
          return;
        }
        setState({ kind: "error", message: error instanceof Error ? error.message : "Couldn't load." });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function handleAdd(text: string, type: BoundaryType) {
    if (state.kind !== "ready") return;
    const result = await createBoundary({
      workspaceId: state.workspace.id,
      text,
      type,
    });
    setState({ ...state, boundaries: result.boundaries });
    setComposerOpen(false);
  }

  async function handleUpdate(id: string, text: string, type: BoundaryType) {
    if (state.kind !== "ready") return;
    const result = await updateBoundary({
      workspaceId: state.workspace.id,
      id,
      text,
      type,
    });
    setState({ ...state, boundaries: result.boundaries });
  }

  async function handleDelete(id: string) {
    if (state.kind !== "ready") return;
    const result = await deleteBoundary({
      workspaceId: state.workspace.id,
      id,
    });
    setState({ ...state, boundaries: result.boundaries });
  }

  return (
    <AppShell>
      <ScreenHeader
        back={{ href: "/space", label: "Us" }}
        showBrand={false}
        title={t("Limits")}
        subtitle={t("The shape of yes.")}
      />
      <Body
        state={state}
        composerOpen={composerOpen}
        onComposerOpen={() => setComposerOpen(true)}
        onComposerClose={() => setComposerOpen(false)}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </AppShell>
  );
}

// ---------- body ----------

function Body({
  state,
  composerOpen,
  onComposerOpen,
  onComposerClose,
  onAdd,
  onUpdate,
  onDelete,
}: {
  state: LoadState;
  composerOpen: boolean;
  onComposerOpen: () => void;
  onComposerClose: () => void;
  onAdd: (text: string, type: BoundaryType) => Promise<void>;
  onUpdate: (id: string, text: string, type: BoundaryType) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const { t } = useLocale();
  if (state.kind === "loading") return <SkeletonList count={4} />;
  if (state.kind === "unauthorized") {
    return (
      <ErrorState
        title={t("Session expired")}
        body={t("Sign in again to see your shared limits.")}
        action={<Link href="/" className="btn-ghost">{t("Back to sign-in")}</Link>}
      />
    );
  }
  if (state.kind === "no-workspace") {
    return (
      <ErrorState
        title={t("No partner space yet")}
        body={t("Limits are shared. You need a paired workspace.")}
        action={<Link href="/space" className="btn-ghost">{t("Open Us")}</Link>}
      />
    );
  }
  if (state.kind === "error") {
    return <ErrorState title={t("Couldn't load")} body={t(state.message)} />;
  }

  const grouped: Record<BoundaryType, Boundary[]> = {
    "Hard No": [],
    "Talk First": [],
    "Soft Limit": [],
    "Yes With Conditions": [],
  };
  for (const b of state.boundaries) {
    if (grouped[b.type]) grouped[b.type].push(b);
  }
  const empty = state.boundaries.length === 0;

  return (
    <div className="space-y-4 px-5 pb-24">
      {composerOpen && (
        <Composer
          onCancel={onComposerClose}
          onSubmit={(text, type) => onAdd(text, type)}
        />
      )}

      {empty && !composerOpen && (
        <EmptyState
          title={t("No limits set yet.")}
          body={t("A short list keeps requests honest. Start with one thing that's a clear no, or one thing you'd want to talk about first.")}
          action={
            <button onClick={onComposerOpen} className="btn-ghost">{t("Add your first limit")}</button>
          }
        />
      )}

      {TYPES.map(({ value, label, helper }) => {
        const items = grouped[value];
        if (!items?.length) return null;
        return (
          <section key={value}>
            <header className="mb-2 mt-2">
              <p className="eyebrow">{t(label)}</p>
              <p className="text-xs text-ink-3">{t(helper)}</p>
            </header>
            <ul className="space-y-2">
              {items.map((b) => (
                <BoundaryRow
                  key={b.id}
                  boundary={b}
                  me={state.auth}
                  onUpdate={onUpdate}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// ---------- rows ----------

function BoundaryRow({
  boundary,
  me,
  onUpdate,
  onDelete,
}: {
  boundary: Boundary;
  me: AuthInfo;
  onUpdate: (id: string, text: string, type: BoundaryType) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(boundary.text);
  const [type, setType] = useState<BoundaryType>(boundary.type);
  const [busy, setBusy] = useState(false);
  const mine = boundary.addedByEmail.toLowerCase() === me.email.toLowerCase();

  async function save() {
    if (!text.trim()) return;
    setBusy(true);
    try { await onUpdate(boundary.id, text.trim(), type); setEditing(false); }
    finally { setBusy(false); }
  }

  async function destroy() {
    setBusy(true);
    try { await onDelete(boundary.id); }
    finally { setBusy(false); }
  }

  if (editing) {
    return (
      <li className="card p-4">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input"
          aria-label={t("Limit")}
          maxLength={160}
          autoFocus
        />
        <div
          className="mt-3 flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label={t("Limit type")}
          onKeyDown={(event) => radioGroupKeyDown(event, TYPE_VALUES, type, setType)}
        >
          {TYPES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={option.value === type}
              tabIndex={radioTabIndex(TYPE_VALUES, type, option.value)}
              onClick={() => setType(option.value)}
              className={[
                "limit-type-chip",
                option.value === type ? "is-active" : "",
              ].join(" ")}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={() => setEditing(false)} className="btn-ghost text-sm" disabled={busy}>
             {t("Cancel")} </button>
          <button type="button" onClick={save} className="btn-primary text-sm" disabled={busy}>
             {t("Save")} </button>
        </div>
      </li>
    );
  }

  return (
    <li className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-body leading-snug text-ink">{boundary.text}</p>
        {mine && (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => { setText(boundary.text); setType(boundary.type); setEditing(true); }}
              className="text-xs text-ink-3 hover:text-ink underline-offset-4 hover:underline"
            >
               {t("Edit")} </button>
            <button
              type="button"
              onClick={destroy}
              disabled={busy}
              className="text-xs underline-offset-4 hover:underline"
              style={{ color: "rgb(var(--no-rgb))" }}
            >
               {t("Delete")} </button>
          </div>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-ink-3">
        <span>{t("by")} {boundary.addedByName || boundary.addedByEmail}</span>
        <span aria-hidden>·</span>
        <span>{relativeTime(boundary.updatedAt || boundary.createdAt)}</span>
      </div>
    </li>
  );
}

function Composer({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (text: string, type: BoundaryType) => Promise<void>;
}) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const [type, setType] = useState<BoundaryType>("Hard No");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(text.trim(), type);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      setBusy(false);
    }
  }

  return (
    <div className="card p-4">
      <p className="font-display text-title text-ink">{t("New limit")}</p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("What do you want to put off-limits or flag?")}
        aria-label={t("New limit")}
        className="input mt-3"
        maxLength={160}
        autoFocus
      />
      {!text.trim() && (
        <div className="limit-starters" aria-label={t("Common limits")}>
          {LIMIT_STARTERS.map((starter) => (
            <button key={starter} type="button" className="limit-starter pressable" onClick={() => setText(t(starter))}>
              {t(starter)}
            </button>
          ))}
        </div>
      )}
      <div
        className="mt-3 grid grid-cols-2 gap-1.5"
        role="radiogroup"
        aria-label={t("Limit type")}
        onKeyDown={(event) => radioGroupKeyDown(event, TYPE_VALUES, type, setType)}
      >
        {TYPES.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === type}
            tabIndex={radioTabIndex(TYPE_VALUES, type, option.value)}
            onClick={() => setType(option.value)}
            className={[
              "rounded-xl border px-3 py-2 text-left text-xs transition",
              option.value === type
                ? "border-primary bg-primary/10 text-ink"
                : "border-line bg-surface text-ink-2 hover:bg-surface-2",
            ].join(" ")}
          >
            <span className="block text-sm text-ink">{t(option.label)}</span>
            <span className="text-ink-3">{t(option.helper)}</span>
          </button>
        ))}
      </div>
      {error && (
        <p className="mt-2 text-sm" role="alert" style={{ color: "rgb(var(--no-rgb))" }}>{t(error)}</p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn-ghost text-sm" disabled={busy}>
           {t("Cancel")} </button>
        <button type="button" onClick={submit} className="btn-primary text-sm" disabled={busy || !text.trim()}>
          {busy ? t("Saving...") : t("Save limit")}
        </button>
      </div>
    </div>
  );
}

function relativeTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 60) return mins <= 1 ? tr("just now") : tr("{count}m ago", { count: mins });
  const hours = Math.round(mins / 60);
  if (hours < 24) return tr("{count}h ago", { count: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return tr("{count}d ago", { count: days });
  return d.toLocaleDateString(tr("en-US"), { month: "short", day: "numeric" });
}
