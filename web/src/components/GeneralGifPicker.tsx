"use client";
/* eslint-disable @next/next/no-img-element -- Preserve animated provider GIFs in static export. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getConfig } from "@/lib/api";
import { useLocale } from "@/lib/locale";
import { safeGeneralGifUrl } from "@/lib/general-gifs";

type Gif = { id: string; title: string; url: string; preview: string };
export default function GeneralGifPicker({ onSend, disabled }: { onSend: (text: string) => Promise<void>; disabled: boolean }) {
  const { locale } = useLocale();
  const ru = locale === "ru";
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Gif[]>([]);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    let cancelled = false;
    getConfig().then(c => {
      if (cancelled) return;
      setKey(c.giphyPublicApiKey || "");
      if (!c.giphyPublicApiKey) setStatus(ru ? "Поиск GIPHY пока не настроен владельцем сервера." : "GIPHY is not configured by the server owner yet.");
    }).catch(() => { if (!cancelled) setStatus(ru ? "Не удалось загрузить настройки." : "Could not load configuration."); });
    return () => { cancelled = true; };
  }, [open, ru]);
  useEffect(() => {
    if (!open || !key || !query.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus(ru ? "Поиск…" : "Searching…");
      try {
        const params = new URLSearchParams({ api_key: key, q: query, rating: "g", limit: "20", lang: ru ? "ru" : "en" });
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
  }, [open, key, query, ru]);
  async function send(url: string) {
    if (sending || disabled) return;
    setSending(true);
    try { await onSend(url); setOpen(false); }
    catch { setStatus(ru ? "Не удалось отправить GIF." : "Could not send GIF."); }
    finally { setSending(false); }
  }
  return <>
    <button type="button" className="chat-attach pressable" disabled={disabled} onClick={() => { setOpen(true); setStatus(""); }} aria-label={ru ? "Обычные GIF — GIPHY" : "General GIFs — GIPHY"} title={ru ? "Обычные GIF" : "General GIFs"}>☺</button>
    {open && createPortal(<dialog ref={dialog} className="general-gif-dialog" onCancel={() => setOpen(false)} aria-label={ru ? "Обычные GIF" : "General GIFs"}>
      <div className="general-gif-head"><strong>{ru ? "Обычные GIF" : "General GIFs"}</strong><button type="button" onClick={() => setOpen(false)}>{ru ? "Закрыть" : "Close"}</button></div>
      <input autoFocus value={query} onChange={e => { setItems([]); setStatus(""); setQuery(e.target.value); }} placeholder={ru ? "Объятия, котики, радость…" : "Hugs, cats, happiness…"} aria-label={ru ? "Поиск обычных GIF" : "Search general GIFs"} />
      <p>{ru ? "Запрос передаётся GIPHY только после открытия поиска. Фильтр: G." : "Queries are sent to GIPHY only after opening search. Rating: G."}</p>
      <p role="status">{status}</p>
      <div className="general-gif-grid">{items.map(g => <button type="button" disabled={disabled || sending} key={g.id} onClick={() => void send(g.url)} aria-label={g.title || "GIF"}><img src={g.preview} alt={g.title || "GIF"} loading="lazy" referrerPolicy="no-referrer" /></button>)}</div>
      <a href="https://giphy.com" target="_blank" rel="noreferrer">{"Powered by GIPHY"}</a>
    </dialog>, document.body)}
  </>;
}
