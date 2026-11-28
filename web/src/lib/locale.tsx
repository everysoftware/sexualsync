"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "ru";
const STORAGE_KEY = "sexualsync:locale";
const ru: Record<string, string> = {
  "Skip to content": "Перейти к содержимому",
  "Primary": "Основная навигация",
  "Home": "Главная", "Play": "Играть", "Ask": "Запрос", "Sext": "Переписка", "Us": "Мы",
  "Settings": "Настройки", "Done": "Готово", "Notifications": "Уведомления", "This device": "Это устройство",
  "Enable": "Включить", "Test": "Проверить", "What to be notified about": "О чём получать уведомления",
  "Customize": "Настроить", "Customize · your own mix": "Настроить · выбрать своё",
  "Privacy": "Конфиденциальность", "Blur the dirty stuff": "Скрывать откровенные материалы",
  "Thumbnails open clean. You decide what to reveal.": "Миниатюры скрыты. Вы сами решаете, что открыть.",
  "Show partner name in notifications": "Показывать имя партнёра в уведомлениях",
  "Off, it reads as new from your partner.": "Если выключено, будет указано только, что пришло новое сообщение от партнёра.",
  "Share attention signals": "Делиться сигналами внимания",
  "Rare heat signals when a Kink or Shelf save holds your focus.": "Показывать партнёру, когда вы задержались на сохранённой фантазии или идее.",
  "Room encryption": "Шифрование комнаты", "Account": "Учётная запись", "Account and data": "Учётная запись и данные",
  "Download or delete your data": "Скачать или удалить данные", "Sign out of this device": "Выйти на этом устройстве",
  "Early access": "Ранний доступ",
  "Sexualsync is in early access. Core privacy, auth, export, deletion, and safety checks are live, but the product is still young. Please use it with someone you trust and report anything weird.": "Sexualsync пока находится в раннем доступе. Основные функции конфиденциальности, входа, экспорта, удаления и проверки безопасности уже работают, но приложение ещё развивается. Пользуйтесь им с теми, кому доверяете, и сообщайте о неполадках.",
  "Language": "Язык", "English": "Английский", "Русский": "Русский", "Russian": "Русский",
  "Display name": "Имя", "Email address": "Адрес электронной почты", "Local account mode": "Вход в аккаунт",
  "I am 18+ and agree to the": "Мне исполнилось 18 лет, и я принимаю",
  "Terms": "Условия использования", "Privacy Policy": "Политику конфиденциальности",
  "Some things are": "О некоторых вещах", "easier": "проще", "than": "чем",
  "say.": "сказать вслух.", "A room for two. No feed, no scroll — just the conversation.": "Комната для двоих. Без ленты и бесконечной прокрутки — только ваш разговор.",
  "Get curious. Get in sync.": "Исследуйте желания. Будьте ближе.",
  "Together": "Вместе", "Limits": "Границы", "Your acts library": "Библиотека практик",
  "Health": "Здоровье", "Private Vault": "Личное хранилище", "Private notes": "Личные заметки",
  "Privacy & data": "Конфиденциальность и данные", "Quick tour": "Краткий обзор",
  "Try again": "Попробовать снова", "Reconnect": "Подключиться снова", "No partner space yet": "Комната партнёра ещё не создана",
  "You're signed in, but this device did not receive your partner space.": "Вы вошли в аккаунт, но комната партнёра не подключена на этом устройстве.",
  "Couldn't confirm your session": "Не удалось подтвердить сеанс",
  "We couldn't verify your Google session. Reconnect and come right back here.": "Не удалось проверить сеанс Google. Подключитесь снова, чтобы вернуться сюда.",
  "available Acts": "доступных практик", "Approved sex, Pile overlaps, and Act counts": "Согласованные близости, совпадения в «Стопке» и число практик",
  "Encrypted clips, moments, reactions, and comments": "Зашифрованные видео, моменты, реакции и комментарии",
  "on this device · never synced": "на этом устройстве · не синхронизируются",
  "See what is stored, what stays here, and how deletion works": "Узнайте, какие данные хранятся и как их удалить",
  "A short map of Home, Play, Ask, Sext, and Us": "Кратко о разделах «Главная», «Играть», «Запрос», «Переписка» и «Мы»",
  "Step 1 · of 3": "Шаг 1 · из 3", "Step 2 · of 3": "Шаг 2 · из 3", "Step 3 · of 3": "Шаг 3 · из 3",
  "Set up your room.": "Создайте комнату.", "Lock it to you two.": "Зашифруйте комнату.", "Send them in.": "Пригласите партнёра.",
  "Anyone with this link can claim the second seat — only the first person to open it.": "По этой ссылке можно занять второе место в комнате. Приглашение получит тот, кто первым откроет ссылку.",
  "Pick a passphrase together. It encrypts everything end-to-end — even we can't read it.": "Придумайте парольную фразу вместе. Она сквозным образом зашифрует данные — даже мы не сможем их прочитать.",
  "A private space for two. Tell us who's in it — you can change anything later.": "Приватное пространство для двоих. Расскажите, кто будет им пользоваться. Всё это можно изменить позже.",
  "Sign in to continue": "Войдите, чтобы продолжить", "You need to sign in before you can set up a room.": "Сначала войдите в аккаунт, чтобы создать комнату.",
  "Back to sign-in": "Вернуться ко входу", "Couldn't load onboarding": "Не удалось загрузить настройку",
  "You go by": "Как к вам обращаться", "Your first name": "Ваше имя", "Partner's first name": "Имя партнёра",
  "What should we call them?": "Как к нему или к ней обращаться?", "Optional. Used in prompts.": "Необязательно. Используется в подсказках.",
  "Room name": "Название комнаты", "Your room": "Ваша комната", "Optional. Only the two of you ever see it.": "Необязательно. Его видите только вы вдвоём.",
  "Creating...": "Создаём…", "Create the room": "Создать комнату", "Next · a private link to share": "Далее · приватная ссылка для партнёра",
  "Room passphrase": "Парольная фраза комнаты", "At least 16 characters": "Не менее 16 символов", "Confirm passphrase": "Повторите парольную фразу",
  "Type it again": "Введите её ещё раз",
  "You and your partner share this one passphrase. It never leaves your devices — so if you both forget it, the room’s contents can’t be recovered by anyone, us included.": "Вы с партнёром будете использовать одну парольную фразу. Она не покидает ваши устройства. Если вы оба её забудете, никто не сможет восстановить данные комнаты — даже мы.",
  "Suggest a strong passphrase": "Предложить надёжную парольную фразу", "Encrypting…": "Шифруем…", "Encrypt the room": "Зашифровать комнату",
  "your partner": "вашему партнёру", "Copied": "Скопировано", "Copy": "Копировать", "Email": "Эл. почта",
  "Messages": "Сообщения", "More": "Ещё", "Open the room": "Открыть комнату", "Regenerating...": "Создаём новую ссылку…",
  "Revoke & regenerate link": "Отозвать и создать новую ссылку",
  "Tell {partner} the passphrase too — separately from this link. Without it, neither of you can open the room, and it can’t be recovered.": "Сообщите парольную фразу {partner} отдельно от этой ссылки. Без неё никто из вас не сможет открыть комнату, а восстановить её будет невозможно.",
  "Expires in 14 days · only the first person to open the link claims the seat.": "Ссылка действует 14 дней. Место получит тот, кто первым её откроет.",
  "Sent by accident? Regenerate above to void the old link.": "Отправили не тому? Создайте новую ссылку выше, чтобы отозвать старую.",
  "Self-hosted": "На вашем сервере", "Private · yours to run": "Приватно · работает у вас",
  "Get curious.": "Исследуйте желания.", "Get in sync.": "Будьте ближе.",
  "A private room for two — explore what you want, trade ideas and kinks, and turn a quiet curiosity into a clear ask. No feed, no profiles, no one else in the room.": "Приватное пространство для двоих: исследуйте желания, делитесь фантазиями и превращайте любопытство в конкретные просьбы. Без ленты, профилей и посторонних.",
  "There is no public sign-up. The whole thing is open source —": "Открытой регистрации нет. Код приложения открыт —",
  "run your own copy": "запустите свою копию", "and your data never leaves your server.": "— и ваши данные останутся на вашем сервере.",
  "A look inside the app": "Взгляд внутрь приложения", "App screenshots": "Скриншоты приложения",
  "Create account / sign in": "Создать аккаунт / войти", "See how it works": "Как это работает",
  "Continue with Google": "Продолжить с Google", "Continue with Google to claim": "Войти через Google и принять приглашение",
  "Sign in": "Войти", "Create account": "Создать аккаунт", "Create": "Создать", "Password": "Пароль",
  "Working...": "Подождите…", "Someone set up a private room and saved one seat for you. Sign in to see who.": "Кто-то создал приватную комнату и пригласил вас. Войдите, чтобы узнать кто.",
  "You've been": "Вас", "invited.": "пригласили.", "Open the app": "Открыть приложение",
  "Home · Play · Ask · Sext · Us": "Главная · Играть · Запрос · Переписка · Мы",
};

type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (source: string) => string };
const LocaleContext = createContext<LocaleContextValue>({ locale: "en", setLocale: () => {}, t: (source) => source });

function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ru" || saved === "en") return saved;
    return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
  } catch { return "en"; }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  useEffect(() => setLocaleState(detectLocale()), []);
  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const t = useCallback((source: string) => locale === "ru" ? (ru[source] ?? source) : source, [locale]);
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() { return useContext(LocaleContext); }
