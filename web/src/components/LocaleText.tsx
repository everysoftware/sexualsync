"use client";
import { useLocale } from "@/lib/locale";
export default function LocaleText({children}: {children: string}) { const {t} = useLocale(); return <>{t(children)}</>; }
