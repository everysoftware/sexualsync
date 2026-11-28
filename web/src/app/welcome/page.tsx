"use client";
import { translate as tr } from "@/lib/locale-string";
import { useLocale } from "@/lib/locale";


/**
 * One-time post-accept welcome. Shown immediately after a user accepts a
 * claimable or email-bound invite. Dismissing it sets a per-workspace flag in
 * localStorage so we don't show it again for that room.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import ScreenHeader from "@/components/ScreenHeader";
import { ErrorState, SkeletonList } from "@/components/States";
import { ApiUnauthorizedError } from "@/lib/api";
import { getProfileCached } from "@/lib/profile-cache";
import "./welcome.css";

type LoadState =
  | { kind: "loading" }
  | { kind: "unauthorized" }
  | { kind: "error"; message: string }
  | { kind: "ready"; workspaceId: string; displayName: string };

const SEEN_PREFIX = "ss:welcome-seen:";

function seenKey(workspaceId: string) {
  return `${SEEN_PREFIX}${workspaceId}`;
}

function markSeen(workspaceId: string) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(seenKey(workspaceId), new Date().toISOString()); } catch {}
}

function hasSeen(workspaceId: string): boolean {
  if (typeof window === "undefined") return false;
  try { return Boolean(window.localStorage.getItem(seenKey(workspaceId))); } catch { return false; }
}

export default function WelcomePage() {
  const { t } = useLocale();
  const router = useRouter();
  // Router-ref pattern: avoid re-running the bootstrap effect on every render
  // if useRouter happens to return a fresh reference. See OnboardingPage for
  // the full reason — this fixes a fetch → setState → re-render → re-fetch
  // loop that visually looks like the page is refreshing.
  const routerRef = useRef(router);
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile = await getProfileCached();
        if (cancelled) return;
        const workspace = profile.activeWorkspace;
        if (!workspace) {
          routerRef.current.replace("/onboarding");
          return;
        }
        if (hasSeen(workspace.id)) {
          routerRef.current.replace("/sexboard");
          return;
        }
        setState({
          kind: "ready",
          workspaceId: workspace.id,
          displayName: workspace.displayName || workspace.name || "Your room",
        });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiUnauthorizedError) {
          setState({ kind: "unauthorized" });
          return;
        }
        setState({
          kind: "error",
          message: error instanceof Error ? error.message : tr("Couldn't load your welcome."),
        });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  function dismiss(workspaceId: string) {
    markSeen(workspaceId);
    router.replace("/sexboard");
  }

  return (
    <AppShell>
      <ScreenHeader
        showBrand
        eyebrow="You're in"
        title={
          state.kind === "ready" ? (
            <>{t("Welcome to")} <em>{state.displayName}</em>.</>
          ) : (
            tr("Welcome.")
          )
        }
        subtitle={t("Here's how the room works.")}
      />
      <Body state={state} onDismiss={dismiss} />
    </AppShell>
  );
}

function Body({
  state,
  onDismiss,
}: {
  state: LoadState;
  onDismiss: (workspaceId: string) => void;
}) {
  const { t } = useLocale();
  if (state.kind === "loading") return <SkeletonList count={3} />;
  if (state.kind === "unauthorized") {
    return (
      <ErrorState
        title={t("Sign in to continue")}
        body={t("You need to sign in to see your room.")}
        action={<Link href="/" className="btn-ghost">{t("Back to sign-in")}</Link>}
      />
    );
  }
  if (state.kind === "error") {
    return <ErrorState title={t("Couldn't load")} body={t(state.message)} />;
  }

  return (
    <div className="welcome-stage">
      <ol className="welcome-list">
        <li>
          <span className="welcome-num">1</span>
          <div>
            <p className="welcome-step-title">{t("Drop kinks in")} <strong>{t("Play")}</strong></p>
            <p className="welcome-step-sub">{t("Catch the spark before either of you has to commit.")}</p>
          </div>
        </li>
        <li>
          <span className="welcome-num">2</span>
          <div>
            <p className="welcome-step-title">{t("Send an Ask with the")} <strong>+</strong></p>
            <p className="welcome-step-sub">{t("One clear ask. Accept, counter, or pass without the awkward pause.")}</p>
          </div>
        </li>
        <li>
          <span className="welcome-num">3</span>
          <div>
            <p className="welcome-step-title">{t("See what's mutual on")} <strong>{t("Home")}</strong></p>
            <p className="welcome-step-sub">{t("Active asks, locked answers, and the overlap that's ready to act on.")}</p>
          </div>
        </li>
        <li>
          <span className="welcome-num">4</span>
          <div>
            <p className="welcome-step-title">{t("Set limits in")} <strong>{t("Us")}</strong></p>
            <p className="welcome-step-sub">{t("Limits, Acts, private notes, account controls.")}</p>
          </div>
        </li>
      </ol>

      <div
        style={{
          margin: "4px 0 4px",
          padding: "13px 15px",
          borderRadius: "12px",
          border: "1px solid var(--accent-fog)",
          background: "var(--accent-mist)",
        }}
      >
        <p className="welcome-step-title">{t("One key step: the room passphrase")}</p>
        <p className="welcome-step-sub">
           {t("Your room is end-to-end encrypted. Your partner will share a passphrase with you separately — keep it handy, you'll need it to unlock the room on each device.")} </p>
      </div>

      <button
        type="button"
        className="btn-primary welcome-cta"
        onClick={() => onDismiss(state.workspaceId)}
      >
         {t("Open the room")} </button>
      <p className="welcome-foot">{t("Revisit anytime · Us &rsaquo; Quick tour")}</p>
    </div>
  );
}
