"use client";
// The owner's measurement tags (lib/site-config.json, key analyticsTags),
// appended to <head> on production builds only: a preview build measures
// nothing (the same line the metadata's preview noindex draws). Renders
// nothing; the page markup is identical with or without the tags.
//
// The only literal addresses in this file are the sanctioned vendor bootstrap
// URLs (www.googletagmanager.com/gtag/js, www.googletagmanager.com/gtm.js,
// www.clarity.ms/tag/, static.cloudflareinsights.com/beacon.min.js); the
// plausible script's address comes from the config (analyticsTags.plausible.src)
// and is never written here. Vendor ids are the config's public identifiers.
// The vendor bootstrap runs as ordinary code in the effect, never as script text.
import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

const PRODUCTION_BUILD = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

export function AnalyticsTags(): null {
  useEffect(() => {
    if (!PRODUCTION_BUILD) return;
    const tags = siteConfig.analyticsTags as AnalyticsTags | undefined;
    if (!tags) return;

    const load = (src: string, attrs: Record<string, string> = {}, defer = false) => {
      // However often a navigation remounts this effect, one copy loads.
      if (document.head.querySelector(`script[src="${src}"]`)) return;
      const script = document.createElement("script");
      script.src = src;
      if (defer) script.defer = true;
      else script.async = true;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      document.head.appendChild(script);
    };

    // GA4.
    if (typeof tags.ga4 === "string" && tags.ga4) {
      const w = window as any;
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() {
        w.dataLayer.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Google Tag Manager.
    if (typeof tags.gtm === "string" && tags.gtm) {
      const w = window as any;
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Microsoft Clarity.
    if (typeof tags.clarity === "string" && tags.clarity) {
      const w = window as any;
      w.clarity =
        w.clarity ||
        function clarity() {
          (w.clarity.q = w.clarity.q || []).push(arguments);
        };
      load(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Cloudflare Web Analytics.
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      load("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible, self-hosted: the address and domain come from the config.
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src && typeof plausible.domain === "string" && plausible.domain) {
      load(plausible.src, { "data-domain": plausible.domain }, true);
    }
  }, []);
  return null;
}
