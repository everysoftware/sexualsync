"use client";

import { useId, useState } from "react";
import { updateWorkspaceSettings } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import type { Workspace } from "@/lib/types";

export default function LaunchAuthSetting({ workspace }: { workspace: Workspace }) {
  const { t } = useLocale();
  const descriptionId = useId();
  const [enabled, setEnabled] = useState(workspace.settings?.reauthOnLaunch !== false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function save() {
    if (busy) return;
    const next = !enabled;
    setBusy(true);
    setError(false);
    try {
      await updateWorkspaceSettings({ workspaceId: workspace.id, reauthOnLaunch: next });
      setEnabled(next);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="settings-row pressable"
        role="switch"
        aria-checked={enabled}
        aria-label={t("Sign in again on each launch")}
        aria-describedby={descriptionId}
        aria-busy={busy}
        disabled={busy}
        onClick={() => void save()}
      >
        <span className="settings-row-copy">
          <span className="settings-row-title">{t("Sign in again on each launch")}</span>
          <span className="settings-row-sub" id={descriptionId}>
            {t("Shared room setting. When off, stay signed in until your session expires or you sign out. Room encryption is unchanged.")}
          </span>
        </span>
        <span className={`switch ${enabled ? "is-on" : ""}`} aria-hidden="true"><span className="switch-thumb" /></span>
      </button>
      {busy && <p role="status">{t("Saving…")}</p>}
      {error && <p role="alert">{t("Couldn't save sign-in preference. Try again.")}</p>}
    </>
  );
}
