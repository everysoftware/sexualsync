"use client";
/* eslint-disable @next/next/no-img-element -- Preserve animated provider GIFs in static export. */
import { useEffect, useState } from "react";
import { getConfig } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import { generalGifSearchParams, safeGeneralGifUrl } from "@/lib/general-gifs";

type Gif = { id: string; title: string; url: string; preview: string };
export default function GeneralGifPicker({ onSend, disabled, onClose }: { onSend: (text: string) => Promise<void>; disabled: boolean; onClose: () => void }) {
  const { locale } = useLocale();
  const ru = locale === "ru";
  const [rating, setRating] = useState(() => {
    if (typeof window === "undefined") return "g";
    try { const saved = localStorage.getItem("ss:giphy:rating"); return ["g", "pg", "pg-13", "r", "all"].includes(saved || "") ? saved! : "g"; } catch { return "g"; }
  });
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
    if (!key || !query.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus(ru ? "Поиск…" : "Searching…");
      try {
        const params = generalGifSearchParams(key, query, ru ? "ru" : "en", rating);
        const response = await fetch(`https://api.giphy.com/v1/gifs/search?${params}`, { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
        if (!response.ok) throw new Error("search");
        const data = await response.json();
        if (controller.signal.aborted) return;
        const gifs: Gif[] = (Array.isArray(data.data) ? data.data : []).flatMap((g: { id: string; title: string; images?: Record<string, { url?: string }> }) => {
          const url = safeGeneralGifUrl(g.images?.downsized?.url || g.images?.original?.url || "");
          const preview = safeGeneralGifUrl(g.images?.fixed_width?.url || url);
          return url && preview ? [{ id: g.id, title: g.title, url, preview }] : [];
        });
        setItems(gifs); setStatus(gifs.length ? "" : ru ? "Ничего не найдено." : "No results.");
      } catch { if (!controller.signal.aborted) setStatus(ru ? "Не удалось найти GIF. Попробуйте ещё раз." : "Could not search GIFs. Try again."); }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, query, ru, rating]);
  async function send(url: string) {
    if (sending || disabled) return;
    setSending(true);
    try { await onSend(url); onClose(); }
    catch { setStatus(ru ? "Не удалось отправить GIF." : "Could not send GIF."); }
    finally { setSending(false); }
  }
  return <div className="general-gif-inline">
      <input className="chat-gif-input" autoFocus value={query} onChange={e => { setItems([]); setStatus(""); setQuery(e.target.value); }} placeholder={ru ? "Объятия, котики, радость…" : "Hugs, cats, happiness…"} aria-label={ru ? "Поиск обычных GIF" : "Search general GIFs"} />
      <label className="general-gif-rating">{ru ? "Рейтинг" : "Rating"}
        <select value={rating} onChange={e => {
          const next = e.target.value; setRating(next); setItems([]); setStatus("");
          try { localStorage.setItem("ss:giphy:rating", next); } catch { /* Optional device preference. */ }
        }}>
          <option value="g">{ru ? "G — для всех" : "G — all ages"}</option>
          <option value="pg">{ru ? "PG — мягкие ограничения" : "PG"}</option>
          <option value="pg-13">{ru ? "PG-13 — от 13 лет" : "PG-13"}</option>
          <option value="r">{ru ? "R — взрослые темы" : "R — mature themes"}</option>
          <option value="all">{ru ? "Все рейтинги GIPHY" : "All GIPHY ratings"}</option>
        </select>
      </label>
      <p className="chat-gif-hint" role="status">{status || (!query.trim() ? (ru ? "Введите запрос. Рейтинг ограничивает выдачу по содержанию." : "Enter a query. Rating limits the content in results.") : "")}</p>
      <div className="general-gif-grid">{items.map(g => <button type="button" disabled={disabled || sending} key={g.id} onClick={() => void send(g.url)} aria-label={g.title || "GIF"}><img src={g.preview} alt={g.title || "GIF"} loading="lazy" referrerPolicy="no-referrer" /></button>)}</div>
      <a className="general-gif-credit" href="https://giphy.com" target="_blank" rel="noreferrer">{"Powered by GIPHY"}</a>
    </div>;
}
