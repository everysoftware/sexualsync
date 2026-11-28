"use client";

import { useLocale, type Locale } from "@/lib/locale";

export default function LocalePicker() {
  const { locale, setLocale, t } = useLocale();
  return (
    <label className="locale-picker">
      <span>{t("Language")}</span>
      <select aria-label={t("Language")} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
        <option value="en">English</option>
        <option value="ru">Русский</option>
      </select>
    </label>
  );
}
