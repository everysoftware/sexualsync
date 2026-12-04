"use client";
import { getActiveLocale, translate as tr } from "@/lib/locale-string";
import { useLocale } from "@/lib/locale";


import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import ScreenHeader from "@/components/ScreenHeader";
import { EmptyState, ErrorState, SkeletonList } from "@/components/States";
import {
  ApiFailureError,
  ApiUnauthorizedError,
  deleteAdminFeedback,
  getAdminDashboard,
  updateAdminMediaRelay,
} from "@/lib/api";
import type {
  AdminDashboardResponse,
  AdminFeedbackItem,
  AdminSystemServiceStatus,
  FeedbackSentiment,
} from "@/lib/types";
import "./admin.css";

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "forbidden" }
  | { kind: "unauthorized" }
  | { kind: "ready"; dashboard: AdminDashboardResponse };

type AdminStatKey = "profilesTotal" | "activeMembers" | "activeWorkspaces" | "feedbackTotal";
type FeedbackFilter = "all" | FeedbackSentiment | "contactable";

const STAT_CARDS: Array<{ key: AdminStatKey; label: string }> = [
  { key: "profilesTotal", label: "Profiles" },
  { key: "activeMembers", label: "Active members" },
  { key: "activeWorkspaces", label: "Active spaces" },
  { key: "feedbackTotal", label: "Feedback" },
];
const FEEDBACK_FILTERS: Array<{ id: FeedbackFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "negative", label: "Issues" },
  { id: "neutral", label: "Ideas" },
  { id: "positive", label: "Good" },
  { id: "contactable", label: "Contact" },
];

async function loadDashboardState(): Promise<LoadState> {
  try {
    const dashboard = await getAdminDashboard();
    return { kind: "ready", dashboard };
  } catch (error) {
    if (error instanceof ApiUnauthorizedError) {
      return { kind: "unauthorized" };
    }
    if (error instanceof ApiFailureError && error.status === 403) {
      return { kind: "forbidden" };
    }
    return { kind: "error", message: error instanceof Error ? error.message : tr("Couldn't load admin.") };
  }
}

export default function AdminPage() {
  const { t } = useLocale();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [deletingFeedbackId, setDeletingFeedbackId] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  async function refresh() {
    setActionMessage("");
    setState({ kind: "loading" });
    setState(await loadDashboardState());
  }

  async function deleteFeedback(item: AdminFeedbackItem) {
    if (!window.confirm(tr("Delete this feedback item?"))) return;
    setDeletingFeedbackId(item.id);
    setActionMessage("");
    try {
      await deleteAdminFeedback({ workspaceId: item.workspaceId, feedbackId: item.id });
      setState(await loadDashboardState());
      setActionMessage(tr("Feedback deleted."));
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : tr("Couldn't delete feedback."));
    } finally {
      setDeletingFeedbackId("");
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const nextState = await loadDashboardState();
      if (!cancelled) setState(nextState);
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <AppShell>
      <ScreenHeader
        back={{ href: "/space", label: "Us" }}
        showBrand={false}
        title={t("Admin")}
        subtitle={state.kind === "ready" ? t("Updated {value0}").replace("{value0}", String(formatDateTime(state.dashboard.generatedAt))) : t("Feedback and product stats.")}
        trailing={
          state.kind === "ready"
            ? <button type="button" className="btn-ghost pressable" onClick={refresh}>{tr("Refresh")}</button>
            : null
        }
      />
      <Body
        state={state}
        actionMessage={actionMessage}
        deletingFeedbackId={deletingFeedbackId}
        onDeleteFeedback={deleteFeedback}
      />
    </AppShell>
  );
}

function Body({
  state,
  actionMessage,
  deletingFeedbackId,
  onDeleteFeedback,
}: {
  state: LoadState;
  actionMessage: string;
  deletingFeedbackId: string;
  onDeleteFeedback: (item: AdminFeedbackItem) => void;
}) {
  const { t } = useLocale();
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>("all");

  if (state.kind === "loading") return <SkeletonList count={4} />;
  if (state.kind === "unauthorized") {
    return (
      <ErrorState
        title={t("Sign in first")}
        body={t("Use the admin Google account to view this dashboard.")}
        action={<a className="btn-primary pressable" href="/api/auth/google?returnTo=%2Fadmin">{t("Sign in")}</a>}
      />
    );
  }
  if (state.kind === "forbidden") {
    return <ErrorState title={t("Admin only")} body={t("This dashboard is restricted to the site owner.")} />;
  }
  if (state.kind === "error") return <ErrorState title={t("Couldn't load Admin")} body={t(state.message)} />;

  const dashboard = state.dashboard;
  const filteredFeedback = filterFeedback(dashboard.feedback, feedbackFilter);
  return (
    <div className="admin-stage">
      <StatsGrid dashboard={dashboard} />
      <PrivacyPanel />
      <OperationsPanel dashboard={dashboard} />
      <MediaRelayPanel initial={dashboard.mediaRelayEnabled !== false} />
      <AIPanel dashboard={dashboard} />
      <SystemStatusPanel dashboard={dashboard} />
      <FeedbackPanel
        dashboard={dashboard}
        feedback={filteredFeedback}
        filter={feedbackFilter}
        onFilter={setFeedbackFilter}
        actionMessage={actionMessage}
        deletingFeedbackId={deletingFeedbackId}
        onDeleteFeedback={onDeleteFeedback}
      />
      <UserPanel dashboard={dashboard} />
    </div>
  );
}

function StatsGrid({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const stats = dashboard.stats;
  return (
    <section className="admin-section" aria-label={t("Admin stats")}>
      <div className="admin-section-head">
        <h2>{t("Overview")}</h2>
        <span>{t("last 7 days tracked")}</span>
      </div>
      <div className="admin-kpi-grid">
        {STAT_CARDS.map((card) => {
          const recent = recentLabel(card.key, stats);
          return (
            <article key={card.key} className="admin-kpi-card">
              <span>{formatNumber(stats[card.key])}</span>
              <p>{t(card.label)}</p>
              <em>{recent}</em>
            </article>
          );
        })}
      </div>
      <div className="admin-pulse-grid">
        <Metric label={t("Activation")} value={`${stats.workspaceActivationRate}%`} sub={tr("{active}/{total} spaces active", { active: stats.activeWorkspaces, total: stats.workspacesTotal })} />
        <Metric label={t("Contactable")} value={`${stats.contactableFeedbackRate}%`} sub={tr("{value0} feedback items", {value0: stats.mayContactFeedback})} />
        <Metric label={t("Issue rate")} value={`${stats.issueFeedbackRate}%`} sub={tr("{value0} issues logged", {value0: stats.feedbackBySentiment.negative})} tone={stats.issueFeedbackRate > 30 ? "negative" : "neutral"} />
        <Metric label={t("Pending invites")} value={stats.pendingInvites} sub={tr("{value0} invited members", {value0: stats.invitedMembers})} />
      </div>
    </section>
  );
}

function PrivacyPanel() {
  const { t } = useLocale();
  return (
    <section className="admin-privacy-card" aria-label={t("Privacy mode")}>
      <span className="admin-privacy-copy">
        <strong>{t("Identifiers masked")}</strong>
        <em>{t("User emails and space names stay partially hidden.")}</em>
      </span>
    </section>
  );
}

function OperationsPanel({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const stats = dashboard.stats;
  return (
    <section className="admin-section" aria-label={t("Operational state")}>
      <div className="admin-section-head">
        <h2>{t("Ops")}</h2>
        <span>{formatDateTime(dashboard.generatedAt)}</span>
      </div>
      <div className="admin-ops-grid">
        <StatusPanel
          title={t("Access")}
          value={t("Owner-only")}
          detail={dashboard.adminAccess}
          tone="secure"
        />
        <StatusPanel
          title={t("Members")}
          value={tr("{count} active", { count: formatNumber(stats.activeMembers) })}
          detail={tr("{invited} invited · {removed} removed", { invited: stats.invitedMembers, removed: stats.removedMembers })}
        />
        <StatusPanel
          title={t("Spaces")}
          value={tr("{count} active", { count: formatNumber(stats.activeWorkspaces) })}
          detail={tr("{value0} deletion pending", {value0: stats.deletionPendingWorkspaces})}
          tone={stats.deletionPendingWorkspaces ? "warning" : "secure"}
        />
      </div>
    </section>
  );
}

function AIPanel({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const ai = dashboard.ai;
  const hour = ai.currentHour;
  const today = ai.today;
  const latest = ai.recent[0];
  const enabledRoutes = ai.routes.filter((route) => route.enabled).length;
  const mode = !ai.configured ? tr("Not configured") : ai.enabled ? tr("Enabled with limits") : tr("Gated off");
  const modeDetail = ai.configured
    ? tr("{model} via {host}", { model: ai.model || tr("Default model"), host: ai.baseHost || tr("provider") })
    : tr("Set provider secrets before enabling.");

  return (
    <section className="admin-section" aria-label={t("AI usage")}>
      <div className="admin-section-head">
        <h2>{t("AI")}</h2>
        <span>{ai.enabled ? t("AI host guarded") : t("AI host protected")}</span>
      </div>
      <div className="admin-ops-grid">
        <StatusPanel
          title={t("Mode")}
          value={mode}
          detail={modeDetail}
          tone={ai.configured && ai.enabled ? "secure" : "warning"}
        />
        <StatusPanel
          title={t("Global cap")}
          value={tr("{count}/min", { count: ai.limits.perMinute })}
          detail={tr("{count}/hour across every user", { count: ai.limits.perHour })}
          tone="secure"
        />
        <StatusPanel
          title={t("Routes")}
          value={tr("{active}/{total} on", { active: enabledRoutes, total: ai.routes.length })}
          detail={t("Routes available with the current configuration; no provider request is made.")}
          tone="neutral"
        />
      </div>
      <div className="admin-pulse-grid">
        <Metric label={t("This hour")} value={formatNumber(hour.total)} sub={tr("{ok} ok · {blocked} blocked", { ok: hour.ok, blocked: hour.blocked })} tone={hour.error || hour.blocked ? "negative" : "neutral"} />
        <Metric label={t("Today")} value={formatNumber(today.total)} sub={tr("{ok} ok · {errors} errors", { ok: today.ok, errors: today.error })} tone={today.error ? "negative" : "neutral"} />
        <Metric label={t("Avg latency")} value={formatMs(hour.avgLatencyMs)} sub={tr("max {value}", { value: formatMs(hour.maxLatencyMs) })} />
        <Metric label={t("Latest AI call")} value={latest ? t(latest.outcome) : t("none")} sub={latest ? latestAiLabel(latest) : t("no calls recorded")} tone={latest?.outcome === "error" ? "negative" : "neutral"} />
      </div>
      <div className="admin-analytics-grid">
        <article className="admin-analytics-card">
          <h3>{t("Route gates")}</h3>
          {ai.routes.map((route) => (
            <div key={route.id} className="admin-route-row">
              <span>{t(route.label)}</span>
              <strong>{route.enabled ? t("On") : t("Off")}</strong>
            </div>
          ))}
        </article>
        <article className="admin-analytics-card">
          <h3>{t("Top routes")}</h3>
          {hour.features.length ? hour.features.slice(0, 6).map((feature) => (
            <div key={feature.id} className="admin-route-row">
              <span>{featureLabel(feature.id)}</span>
              <strong>{feature.total}</strong>
            </div>
          )) : (
            <p>{t("No AI calls this hour.")}</p>
          )}
        </article>
      </div>
    </section>
  );
}

function SystemStatusPanel({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const status = dashboard.systemStatus;
  const orderedServices = [...status.services].sort((a, b) => statusRank(a.status) - statusRank(b.status));
  return (
    <section className="admin-section" aria-label={t("System status")}>
      <div className="admin-section-head">
        <h2>{t("Status")}</h2>
        <span>{status.ok ? t("critical systems up") : t("critical issue")}</span>
      </div>
      <div className="admin-status-strip" aria-label={t("Status summary")}>
        <Metric label={t("Down")} value={status.summary.down || 0} sub="critical or service" tone={status.summary.down ? "negative" : "neutral"} />
        <Metric label={t("Warnings")} value={status.summary.warning || 0} sub="needs attention" tone={status.summary.warning ? "negative" : "neutral"} />
        <Metric label={t("Healthy")} value={status.summary.ok || 0} sub="checks passing" />
      </div>
      <div className="admin-service-list">
        {orderedServices.map((service) => (
          <article key={service.id} className={`admin-service-row is-${service.status}`}>
            <span className="admin-service-dot" aria-hidden="true" />
            <span className="admin-service-copy">
              <strong>{t(service.label)}</strong>
              <em>{t(service.detail)}</em>
            </span>
            <small>{statusLabel(service.status)}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: number | string;
  sub?: string;
  tone?: "neutral" | "negative";
}) {
  const { t } = useLocale();
  return (
    <span className={`admin-metric is-${tone}`}>
      <strong>{typeof value === "string" ? t(value) : value}</strong>
      <em>{t(label)}</em>
      {sub && <small>{t(sub)}</small>}
    </span>
  );
}

function StatusPanel({
  title,
  value,
  detail,
  tone = "neutral",
}: {
  title: string;
  value: string;
  detail: string;
  tone?: "neutral" | "secure" | "warning";
}) {
  const { t } = useLocale();
  return (
    <article className={`admin-status-panel is-${tone}`}>
      <span>{t(title)}</span>
      <strong>{typeof value === "string" ? t(value) : value}</strong>
      <p>{t(detail)}</p>
    </article>
  );
}

function FeedbackPanel({
  dashboard,
  feedback,
  filter,
  onFilter,
  actionMessage,
  deletingFeedbackId,
  onDeleteFeedback,
}: {
  dashboard: AdminDashboardResponse;
  feedback: AdminFeedbackItem[];
  filter: FeedbackFilter;
  onFilter: (filter: FeedbackFilter) => void;
  actionMessage: string;
  deletingFeedbackId: string;
  onDeleteFeedback: (item: AdminFeedbackItem) => void;
}) {
  const { t } = useLocale();
  return (
    <section className="admin-section" aria-label={t("Recent feedback")}>
      <div className="admin-section-head">
        <h2>{t("Feedback")}</h2>
        <span>{dashboard.feedback.length}  {t("total")}</span>
      </div>
      <FeedbackAnalytics dashboard={dashboard} />
      <div className="admin-filter-tabs" role="tablist" aria-label={t("Feedback filter")}>
        {FEEDBACK_FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`admin-filter-button pressable ${filter === item.id ? "is-active" : ""}`}
            onClick={() => onFilter(item.id)}
          >
            {t(item.label)}
          </button>
        ))}
      </div>
      {actionMessage && <p className="admin-action-note">{actionMessage}</p>}
      {!feedback.length ? (
        <EmptyState title={t("No matching feedback.")} body={t("Try a different filter.")} />
      ) : (
        <div className="admin-feedback-list">
          {feedback.map((item) => (
            <article key={item.id} className="admin-feedback-card">
              <div className="admin-feedback-meta">
                <span className={`admin-feedback-sentiment is-${item.sentiment}`}>{t(labelForSentiment(item.sentiment))}</span>
                <span>{formatDateTime(item.at)}</span>
              </div>
              <p>{t(item.message)}</p>
              <div className="admin-feedback-foot">
                <span>{feedbackPersonLabel(item)}</span>
                <span>{workspaceLabel(item.workspaceName, item.workspaceId)}</span>
                {item.route && <span>{item.route}</span>}
                {item.mayContact && <strong>{t("May contact")}</strong>}
              </div>
              <div className="admin-feedback-actions">
                <button
                  type="button"
                  className="admin-delete-button pressable"
                  disabled={deletingFeedbackId === item.id}
                  onClick={() => onDeleteFeedback(item)}
                >
                  {deletingFeedbackId === item.id ? t("Deleting") : t("Delete")}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function FeedbackAnalytics({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const stats = dashboard.stats;
  const sentimentTotal = Math.max(1, stats.feedbackTotal);
  const topRoutes = stats.topFeedbackRoutes;
  return (
    <div className="admin-analytics-grid">
      <article className="admin-analytics-card">
        <h3>{t("Sentiment mix")}</h3>
        <PercentMeter label={t("Good")} value={stats.feedbackBySentiment.positive} total={sentimentTotal} tone="positive" />
        <PercentMeter label={t("Ideas")} value={stats.feedbackBySentiment.neutral} total={sentimentTotal} tone="neutral" />
        <PercentMeter label={t("Issues")} value={stats.feedbackBySentiment.negative} total={sentimentTotal} tone="negative" />
      </article>
      <article className="admin-analytics-card">
        <h3>{t("Top surfaces")}</h3>
        {topRoutes.length ? topRoutes.map((item) => (
          <div key={item.route} className="admin-route-row">
            <span>{item.route}</span>
            <strong>{item.count}</strong>
          </div>
        )) : (
          <p>{t("No route data yet.")}</p>
        )}
      </article>
    </div>
  );
}

function PercentMeter({
  label,
  value,
  total,
  tone,
}: {
  label: string;
  value: number;
  total: number;
  tone: "positive" | "neutral" | "negative";
}) {
  const { t } = useLocale();
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className={`admin-percent-row is-${tone}`}>
      <span>
        <em>{t(label)}</em>
        <strong>{typeof value === "string" ? t(value) : value}</strong>
      </span>
      <div className="admin-percent-track" aria-hidden="true">
        <i style={{ width: `${Math.max(value ? 8 : 0, percent)}%` }} />
      </div>
    </div>
  );
}

function UserPanel({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const { t } = useLocale();
  const stats = dashboard.stats;
  return (
    <section className="admin-section" aria-label={t("User stats")}>
      <div className="admin-section-head">
        <h2>{t("Users")}</h2>
        <span>{dashboard.recentProfiles.length}  {t("recent profiles")}</span>
      </div>
      <div className="admin-status-strip" aria-label={t("User status counts")}>
        <Metric label={t("Profiles 7d")} value={stats.profilesLast7d} sub="new sign-ins" />
        <Metric label={t("Spaces 7d")} value={stats.workspacesLast7d} sub="created rooms" />
        <Metric label={t("Active members")} value={stats.memberStatusCounts.active || 0} sub="across active spaces" />
      </div>
      <div className="admin-split-grid">
        <div className="admin-table-card">
          <h3>{t("Recent profiles")}</h3>
          {dashboard.recentProfiles.length ? dashboard.recentProfiles.map((profile) => (
            <div key={profile.id} className="admin-row">
              <span>
                <strong>{t("Profile")}</strong>
                <em>{maskEmail(profile.email)}</em>
                {profile.workspaceNames.length > 0 && (
                  <small>{tr("Spaces: {count}", { count: profile.workspaceNames.length })}</small>
                )}
              </span>
              <small>{formatDate(profile.createdAt)}</small>
            </div>
          )) : <p className="admin-empty-copy">{t("No profiles yet.")}</p>}
        </div>
        <div className="admin-table-card">
          <h3>{t("Spaces")}</h3>
          {dashboard.workspaces.length ? dashboard.workspaces.map((workspace) => (
            <div key={workspace.id} className="admin-row">
              <span>
                <strong>{workspaceLabel(workspace.name, workspace.id)}</strong>
                <em>{t(workspace.status)} · {formatDate(workspace.updatedAt || workspace.createdAt)}</em>
              </span>
              <small>{workspace.members.active}  {t("active")}</small>
            </div>
          )) : <p className="admin-empty-copy">{t("No spaces yet.")}</p>}
        </div>
      </div>
    </section>
  );
}

function labelForSentiment(value: AdminFeedbackItem["sentiment"]) {
  if (value === "positive") return "Good";
  if (value === "negative") return "Issue";
  return "Idea";
}

function filterFeedback(feedback: AdminFeedbackItem[], filter: FeedbackFilter) {
  if (filter === "all") return feedback;
  if (filter === "contactable") return feedback.filter((item) => item.mayContact);
  return feedback.filter((item) => item.sentiment === filter);
}

function statusRank(status: AdminSystemServiceStatus) {
  if (status === "down") return 0;
  if (status === "warning") return 1;
  if (status === "ok") return 2;
  return 3;
}

function statusLabel(status: AdminSystemServiceStatus) {
  if (status === "ok") return tr("Up");
  if (status === "warning") return tr("Check");
  if (status === "down") return tr("Down");
  return tr("Off");
}

function recentLabel(key: AdminStatKey, stats: AdminDashboardResponse["stats"]) {
  if (key === "profilesTotal") return tr("+{count} in 7d", { count: stats.profilesLast7d });
  if (key === "activeWorkspaces") return tr("+{count} in 7d", { count: stats.workspacesLast7d });
  if (key === "feedbackTotal") return tr("+{count} in 7d", { count: stats.feedbackLast7d });
  return tr("unique active emails");
}

function feedbackPersonLabel(item: AdminFeedbackItem) {
  return item.email ? maskEmail(item.email) : tr("Private user");
}

function workspaceLabel(name: string, id: string) {
  return tr("Space {value0}", {value0: shortId(id || name)});
}

function shortId(value: string) {
  return (value || "unknown").replace(/[^a-z0-9]/gi, "").slice(-6).padStart(6, "0");
}

function featureLabel(value: string) {
  return value
    .split(/[:-]/)
    .filter(Boolean)
    .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
    .join(" ") || tr("Unknown");
}

function latestAiLabel(item: AdminDashboardResponse["ai"]["recent"][number]) {
  const when = formatDateTime(item.at);
  const reason = item.reason && item.reason !== "ok" ? ` · ${item.reason}` : "";
  return `${featureLabel(item.feature)} · ${when}${reason}`;
}

function formatMs(value: number) {
  const ms = Math.max(0, Math.round(Number(value) || 0));
  if (ms >= 1000) return `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)}s`;
  return `${ms}ms`;
}

function maskEmail(email: string) {
  const [local = "", domain = ""] = email.split("@");
  if (!email || !domain) return tr("Private user");
  const localHead = local.slice(0, 1) || "*";
  const domainParts = domain.split(".");
  const domainName = domainParts[0] || "";
  const domainSuffix = domainParts.slice(1).join(".");
  const maskedDomain = domainName ? `${domainName.slice(0, 1)}***` : "***";
  return `${localHead}***@${maskedDomain}${domainSuffix ? `.${domainSuffix}` : ""}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(getActiveLocale()).format(value);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return tr("Unknown");
  return new Intl.DateTimeFormat(getActiveLocale(), {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return tr("Unknown");
  return new Intl.DateTimeFormat(getActiveLocale(), {
    month: "short",
    day: "numeric",
  }).format(date);
}

function MediaRelayPanel({ initial }: { initial: boolean }) {
  const { locale } = useLocale(); const ru = locale === "ru";
  const [enabled, setEnabled] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    setSaving(true); setError("");
    try { const result = await updateAdminMediaRelay(!enabled); setEnabled(result.mediaRelayEnabled); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save setting"); }
    finally { setSaving(false); }
  }
  return <section className="admin-section" aria-label={ru ? "Загрузка видео" : "Video delivery"}>
    <h2>{ru ? "Серверная загрузка видео" : "Server video relay"}</h2>
    <p>{ru ? "Передавать видео RedGIFs через этот сервер для совместимости с iPhone. Это увеличивает серверный трафик. При выключении используется встроенный плеер RedGIFs: видео загружается с устройства напрямую у провайдера." : "Relay RedGIFs videos through this server for iPhone compatibility. This increases server traffic. When off, the embedded RedGIFs player loads videos directly from the provider on the device."}</p>
    <button className="admin-media-toggle" role="switch" aria-checked={enabled} disabled={saving} onClick={() => void toggle()} aria-label={ru ? "Серверная загрузка видео" : "Server video relay"}>
      <span className="admin-media-toggle-track" aria-hidden="true"><span /></span>
      {saving ? (ru ? "Сохранение…" : "Saving…") : enabled ? (ru ? "Включена" : "On") : (ru ? "Выключена" : "Off")}
    </button>
    {error && <p role="alert">{error}</p>}
  </section>;
}
