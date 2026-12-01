"use client";

import {Analytics} from "@vercel/analytics/next";
import {useEffect, useState, useSyncExternalStore} from "react";

import type {Locale} from "@/i18n/config";

const measurementId = "G-QX6RH6L9P4";
const consentKey = "borntofeast-analytics-consent-v2";
type Consent = "accepted" | "declined" | null;
let sessionConsent: Consent = null;
const listeners = new Set<() => void>();

const labels = {
  en: {
    title: "We use cookies",
    message: "With your permission, we use Google Analytics and Vercel Web Analytics to understand how visitors use the site and which recipes are most popular. Google Analytics uses cookies. You can change your choice at any time under Cookie settings in the footer.",
    accept: "Accept analytics",
    decline: "Reject analytics",
    settings: "Cookie settings",
  },
  no: {
    title: "Vi bruker informasjonskapsler",
    message: "Med ditt samtykke bruker vi Google Analytics og Vercel Web Analytics for å forstå hvordan besøkende bruker nettstedet og hvilke oppskrifter som er mest populære. Google Analytics bruker informasjonskapsler. Du kan når som helst endre valget ditt under Innstillinger for informasjonskapsler nederst på siden.",
    accept: "Godta analyse",
    decline: "Avvis analyse",
    settings: "Innstillinger for informasjonskapsler",
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getConsent(): Consent {
  try {
    const stored = window.localStorage.getItem(consentKey);
    return stored === "accepted" || stored === "declined" ? stored : null;
  } catch {
    return sessionConsent;
  }
}

export function AnalyticsConsent({locale}: {locale: Locale}) {
  const consent = useSyncExternalStore(subscribe, getConsent, () => null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const copy = labels[locale];

  useEffect(() => {
    const existingTag = document.getElementById("borntofeast-google-analytics");
    if (consent !== "accepted") {
      if (existingTag) window.location.reload();
      return;
    }
    if (existingTag) return;

    const browser = window as Window & {dataLayer?: unknown[]};
    const dataLayer = (browser.dataLayer ??= []);
    function gtag(...command: unknown[]): void;
    function gtag() {
      // eslint-disable-next-line prefer-rest-params -- The Google tag queues an arguments object.
      dataLayer.push(arguments);
    }
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag("js", new Date());
    gtag("config", measurementId, {allow_google_signals: false});

    const script = document.createElement("script");
    script.id = "borntofeast-google-analytics";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.appendChild(script);
  }, [consent]);

  function choose(value: Exclude<Consent, null>) {
    sessionConsent = value;
    try {
      window.localStorage.setItem(consentKey, value);
    } catch {
      // Keep the choice for this page if storage is unavailable.
    }
    setSettingsOpen(false);
    listeners.forEach((listener) => listener());
  }

  const showChoices = consent === null || settingsOpen;
  const buttonClass = "min-h-11 border-2 border-[#240B36] bg-[#fff3c7] px-3 py-2 text-sm font-bold hover:bg-[#ffd447] focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <>
      {consent === "accepted" ? (
        <Analytics beforeSend={(event) => {
          if (getConsent() !== "accepted") return null;
          const url = new URL(event.url);
          return {...event, url: url.origin + url.pathname};
        }} />
      ) : null}
      <button
        type="button"
        className="mt-4 block min-h-11 text-sm underline underline-offset-4"
        aria-expanded={showChoices}
        aria-controls={showChoices ? "analytics-cookie-settings" : undefined}
        onClick={() => setSettingsOpen(true)}
      >
        {copy.settings}
      </button>
      {showChoices ? (
        <aside
          id="analytics-cookie-settings"
          aria-labelledby="analytics-cookie-heading"
          className="fixed inset-x-4 bottom-4 z-50 border-4 border-[#240B36] bg-[#fff3c7] p-4 shadow-[5px_5px_0_#240B36] sm:left-auto sm:max-w-md"
        >
          <h2 id="analytics-cookie-heading" className="font-serif text-xl font-black">
            {copy.title}
          </h2>
          <p className="mt-2 leading-snug">{copy.message}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" className={buttonClass} onClick={() => choose("accepted")}>
              {copy.accept}
            </button>
            <button type="button" className={buttonClass} onClick={() => choose("declined")}>
              {copy.decline}
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
