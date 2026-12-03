"use client";
/* eslint-disable @next/next/no-img-element -- Preserve animated provider GIFs in static export. */
import { type ReactNode, useEffect, useState } from "react";
import { getConfig } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import { generalGifSearchParams, generalGifRatingAllowed, safeGeneralGifUrl } from "@/lib/general-gifs";

const RATINGS = ["g", "pg", "pg-13", "r"] as const;

type Gif = { id: string; title: string; url: string; preview: string };
export default function GeneralGifPicker({ onSend, disabled, onClose, controls }: { controls?: ReactNode; onSend: (text: string) => Promise<void>; disabled: boolean; onClose: () => void }) {
  const { locale } = useLocale();
  const ru = locale === "ru";
  const [ratings, setRatings] = useState<string[]>(() => {
    if (typeof window === "undefined") return [...RATINGS];
    try {
      const saved = JSON.parse(localStorage.getItem("ss:giphy:ratings:v2") || "null");
      return Array.isArray(saved) ? RATINGS.filter(r => saved.includes(r)) : [...RATINGS];
    } catch { return [...RATINGS]; }
  });
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const rating = ratings.length === RATINGS.length ? "all" : [...RATINGS].reverse().find(r => ratings.includes(r)) || "g";
  const selectedRatings = ratings.join(",");
  const [key, setKey] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Gif[]>([]);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    let cancelled = false;
    getConfig().then(c => {
      if (cancelled) return;
      setKey(c.giphyPublicApiKey || "");
      if (!c.giphyPublicApiKey) setStatus(ru ? "Поиск GIPHY пока не настроен владельцем сервера." : "GIPHY is not configured by the server owner yet.");
    }).catch(() => { if (!cancelled) setStatus(ru ? "Не удалось загрузить настройки." : "Could not load configuration."); });
    return () => { cancelled = true; };
  }, [ru]);
  useEffect(() => {
    if (!key || !query.trim() || !selectedRatings) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus(ru ? "Поиск…" : "Searching…");
      try {
        const params = generalGifSearchParams(key, query, ru ? "ru" : "en", rating);
        params.set("limit", "50");
        params.set("offset", String(offset));
        const response = await fetch(`https://api.giphy.com/v1/gifs/search?${params}`, { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
        if (!response.ok) throw new Error("search");
        const data = await response.json();
        if (controller.signal.aborted) return;
        const gifs: Gif[] = (Array.isArray(data.data) ? data.data : []).flatMap((g: { id: string; title: string; rating?: string; images?: Record<string, { url?: string }> }) => {
          if (!generalGifRatingAllowed(g.rating, selectedRatings.split(","))) return [];
          const url = safeGeneralGifUrl(g.images?.downsized?.url || g.images?.original?.url || "");
          const preview = safeGeneralGifUrl(g.images?.fixed_width?.url || url);
          return url && preview ? [{ id: g.id, title: g.title, url, preview }] : [];
        });
        setItems(previous => offset ? [...previous, ...gifs.filter(g => !previous.some(p => p.id === g.id))] : gifs);
        setHasMore(offset + 50 < Math.min(Number(data.pagination?.total_count) || 0, 500));
        setStatus(gifs.length || offset ? "" : ru ? "На этой странице нет GIF выбранных рейтингов." : "No GIFs with the selected ratings on this page.");
      } catch { if (!controller.signal.aborted) setStatus(ru ? "Не удалось найти GIF. Попробуйте ещё раз." : "Could not search GIFs. Try again."); }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, query, ru, rating, selectedRatings, offset]);
  async function send(url: string) {
    if (sending || disabled) return;
    setSending(true);
    try { await onSend(url); onClose(); }
    catch { setStatus(ru ? "Не удалось отправить GIF." : "Could not send GIF."); }
    finally { setSending(false); }
  }
  return <div className="general-gif-inline">
      <input className="chat-gif-input" autoFocus value={query} onChange={e => { setItems([]); setStatus(""); setOffset(0); setHasMore(false); setQuery(e.target.value); }} placeholder={ru ? "Объятия, котики, радость…" : "Hugs, cats, happiness…"} aria-label={ru ? "Поиск обычных GIF" : "Search general GIFs"} />
      <div className="general-gif-tools">
      <fieldset className="general-gif-ratings">
        <legend className="sr-only">{ru ? "Показывать рейтинги" : "Include ratings"}</legend>
        <div className="general-gif-rating-options">{RATINGS.map((value, index) => <label key={value} className="general-gif-rating-option" title={(ru ? ["Для всех", "Мягкие темы", "От 13 лет", "Взрослые темы"] : ["All ages", "Parental guidance", "Ages 13+", "Mature themes"])[index]}>
          <input type="checkbox" checked={ratings.includes(value)} onChange={() => {
            const next = RATINGS.filter(r => r === value ? !ratings.includes(r) : ratings.includes(r));
            setRatings(next); setOffset(0); setItems([]); setStatus(""); setHasMore(false);
            try { localStorage.setItem("ss:giphy:ratings:v2", JSON.stringify(next)); } catch { /* Optional device preference. */ }
          }} />
          <span className="general-gif-rating-check" aria-hidden="true">✓</span>
          <span><strong>{value.toUpperCase()}</strong><small>{(ru ? ["Для всех", "Мягкие темы", "От 13 лет", "Взрослые темы"] : ["All ages", "Parental guidance", "Ages 13+", "Mature themes"])[index]}</small></span>
        </label>)}</div>
      </fieldset>
      <div className="general-gif-source-actions">{controls}</div>
      </div>
      <p className="chat-gif-hint" role="status">{!ratings.length ? (ru ? "Выберите хотя бы один рейтинг." : "Select at least one rating.") : status || (!query.trim() ? (ru ? "Что хотите отправить?" : "What would you like to send?") : "")}</p>
      <div className="general-gif-grid">{items.map(g => <button type="button" disabled={disabled || sending} key={g.id} onClick={() => void send(g.url)} aria-label={g.title || "GIF"}><img src={g.preview} alt={g.title || "GIF"} loading="lazy" referrerPolicy="no-referrer" /></button>)}</div>
      {hasMore && <button className="general-gif-more" type="button" disabled={status === (ru ? "Поиск…" : "Searching…")} onClick={() => setOffset(n => n + 50)}>{ru ? "Показать ещё" : "Show more"}</button>}
      <a className="general-gif-credit" href="https://giphy.com" target="_blank" rel="noreferrer">{"Powered by GIPHY"}</a>
    </div>;
}
