"use client";
import { useLocale } from "@/lib/locale";

import BrandWordmark from "@/components/BrandWordmark";
import "../signin-preview.css";

const GOOGLE_SIGN_IN_URL = "/api/auth/google?returnTo=%2Fsexboard";

export default function SignInMockupB() {
  const { t } = useLocale();
  return (
    <main className="surface signin min-h-screen">
      <div className="atmosphere" aria-hidden="true">
        <div className="atm-top" />
        <div className="atm-bottom" />
        <div className="grain" />
      </div>

      <span className="preview-tag" aria-hidden="true">
         {t("Preview · Mockup")} <b>{t("B")}</b>  {t("· Sealed")} </span>

      <header className="signin-header">
        <BrandWordmark />
      </header>

      <section className="pb-stage">
        <p className="pb-eyebrow">{t("For two")}</p>
        <h1 className="h-intimate pb-headline">
          <span>{t("Cross the")}</span>
          <span>{t("threshold.")}</span>
        </h1>

        <div className="pb-ornament" aria-hidden="true">
          <i />
          <svg viewBox="0 0 12 12" fill="none">
            <path
              d="M6 1 L7 5 L11 6 L7 7 L6 11 L5 7 L1 6 L5 5 Z"
              fill="currentColor"
              opacity="0.85"
            />
          </svg>
          <i />
        </div>

        <div className="pb-card">
          <h2 className="pb-card-title">{t("Step inside")}</h2>
          <p className="pb-card-sub">
             {t("For couples ready to discuss the things they've never said out loud.")} </p>

          <a className="pb-cta pressable" href={GOOGLE_SIGN_IN_URL}>
            <span className="pb-cta-glyph" aria-hidden="true">{t("g")}</span>
             {t("Continue with Google")} </a>

          <hr className="pb-card-divider" />

          <a className="pb-ghost" href={GOOGLE_SIGN_IN_URL}>
             {t("Have an invite?")} <u>{t("Enter the code")}</u>
          </a>
        </div>

        <p className="pb-foot">
          18+ ·{" "}
          <a href="/privacy.html">{t("Trust")}</a> ·{" "}
          <a href="/terms.html">{t("Terms")}</a>
        </p>

        <nav className="preview-switcher" aria-label={t("Mockup switcher")}>
          <a href="/v1-preview/signin-a">{t("A · Hushed")}</a>
          <a href="/v1-preview/signin-b" aria-current="page">{t("B · Sealed")}</a>
          <a href="/v1-preview/signin-c">{t("C · Teaser")}</a>
        </nav>
      </section>
    </main>
  );
}
