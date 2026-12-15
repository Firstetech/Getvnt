import type { BrandSettings } from "./types";

/**
 * Convert a hex color (#rgb or #rrggbb) to a space-separated HSL triplet
 * ("H S% L%") which is the format the theme CSS variables expect, e.g.
 * `hsl(var(--primary))`.
 */
export function hexToHslTriplet(hex: string): string {
  let value = hex.trim().replace("#", "");
  if (value.length === 3) {
    value = value
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) {
    return "0 0% 0%";
  }

  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    switch (max) {
      case r:
        hue = ((g - b) / delta) % 6;
        break;
      case g:
        hue = (b - r) / delta + 2;
        break;
      default:
        hue = (r - g) / delta + 4;
        break;
    }
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  const h = Math.round(hue);
  const s = Math.round(saturation * 100);
  const l = Math.round(lightness * 100);
  return `${h} ${s}% ${l}%`;
}

/**
 * Apply brand settings to the document as CSS custom properties so the whole
 * app recolors and re-fonts instantly.
 */
export function applyBrandSettings(settings: BrandSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const primary = hexToHslTriplet(settings.colorPrimary);
  const secondary = hexToHslTriplet(settings.colorSecondary);
  const navy = hexToHslTriplet(settings.colorNavy);

  root.style.setProperty("--primary", primary);
  root.style.setProperty("--secondary", primary);
  root.style.setProperty("--accent", primary);
  root.style.setProperty("--ring", primary);
  root.style.setProperty("--teal", secondary);
  root.style.setProperty("--navy", navy);

  root.style.setProperty("--brand-primary", settings.colorPrimary);
  root.style.setProperty("--brand-secondary", settings.colorSecondary);
  root.style.setProperty("--brand-navy", settings.colorNavy);

  root.style.setProperty("--font-heading", `"${settings.fontHeading}", sans-serif`);
  root.style.setProperty("--font-sans-body", `"${settings.fontBody}", Arial, sans-serif`);
  root.style.setProperty("--font-sans", `"${settings.fontBody}", Arial, sans-serif`);

  // Update the favicon live.
  const iconLinks = document.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
  );
  if (settings.favicon) {
    if (iconLinks.length === 0) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = settings.favicon;
      document.head.appendChild(link);
    } else {
      iconLinks.forEach((link) => {
        link.href = settings.favicon;
      });
    }
  }
}

export function loadStoredSettings(): BrandSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("getvnt-brand-settings");
    if (!raw) return null;
    return JSON.parse(raw) as BrandSettings;
  } catch {
    return null;
  }
}

export function persistSettings(settings: BrandSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("getvnt-brand-settings", JSON.stringify(settings));
  } catch {
    /* storage may be full (large logo uploads) - ignore */
  }
}
