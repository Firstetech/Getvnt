"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import { BrandSettings, BrandTheme, defaultBrandSettings } from "./types";
import { applyBrandSettings, loadStoredSettings, persistSettings } from "./utils";

type BrandContextType = {
  settings: BrandSettings;
  theme: BrandTheme;
  updateSettings: (patch: Partial<BrandSettings>) => void;
  setSettings: (settings: BrandSettings) => void;
  resetSettings: () => void;
};

const BrandContext = createContext<BrandContextType | undefined>(undefined);

// Default logo paths for fallback when BrandProvider is not available
const DEFAULT_LOGO_PATHS = {
  logoLight: "/images/logo-light.svg",
  logoDark: "/images/logo-dark.svg",
  logoWhite: "/images/logo-white.svg",
  logoBlack: "/images/logo-black.svg",
};

function themeFromSettings(settings: BrandSettings): BrandTheme {
  return {
    logoLight: settings.logoLight,
    logoDark: settings.logoDark,
    logoWhite: settings.logoWhite,
    logoBlack: settings.logoBlack,
    faviconLight: settings.favicon,
    faviconDark: settings.favicon,
  };
}

export const BrandProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettingsState] = useState<BrandSettings>(defaultBrandSettings);
  const hydrated = useRef(false);

  // Hydrate from localStorage once on the client.
  useEffect(() => {
    const stored = loadStoredSettings();
    const merged = stored ? { ...defaultBrandSettings, ...stored } : defaultBrandSettings;
    setSettingsState(merged);
    applyBrandSettings(merged);
    hydrated.current = true;
  }, []);

  // Apply + persist whenever settings change (after hydration).
  useEffect(() => {
    if (!hydrated.current) return;
    applyBrandSettings(settings);
    persistSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<BrandSettings>) => {
    setSettingsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setSettings = useCallback((next: BrandSettings) => {
    setSettingsState({ ...defaultBrandSettings, ...next });
  }, []);

  const resetSettings = useCallback(() => {
    setSettingsState(defaultBrandSettings);
  }, []);

  const theme = useMemo(() => themeFromSettings(settings), [settings]);

  return (
    <BrandContext.Provider
      value={{ settings, theme, updateSettings, setSettings, resetSettings }}
    >
      {children}
    </BrandContext.Provider>
  );
};

export const useBrand = () => {
  const context = useContext(BrandContext);
  if (!context) {
    // Return default settings when outside BrandProvider (fallback for auth pages)
    return {
      settings: { ...defaultBrandSettings, 
        logoLight: DEFAULT_LOGO_PATHS.logoLight,
        logoDark: DEFAULT_LOGO_PATHS.logoDark,
        logoWhite: DEFAULT_LOGO_PATHS.logoWhite,
        logoBlack: DEFAULT_LOGO_PATHS.logoBlack,
      },
      theme: {
        logoLight: DEFAULT_LOGO_PATHS.logoLight,
        logoDark: DEFAULT_LOGO_PATHS.logoDark,
        logoWhite: DEFAULT_LOGO_PATHS.logoWhite,
        logoBlack: DEFAULT_LOGO_PATHS.logoBlack,
        faviconLight: DEFAULT_LOGO_PATHS.logoLight,
        faviconDark: DEFAULT_LOGO_PATHS.logoDark,
      },
      updateSettings: () => {},
      setSettings: () => {},
      resetSettings: () => {},
    };
  }
  return context;
};
