export interface BrandSettings {
  colorPrimary: string;   // hex
  colorSecondary: string; // hex (teal / accent)
  colorNavy: string;      // hex (dark)
  logoLight: string;
  logoDark: string;
  logoWhite: string;
  logoBlack: string;
  favicon: string;
  fontHeading: string;
  fontBody: string;
}

export interface BrandTheme {
  logoLight: string;
  logoDark: string;
  logoWhite: string;
  logoBlack: string;
  faviconLight: string;
  faviconDark: string;
}

export const STORAGE_KEY = "getvnt-brand-settings";

export const defaultBrandSettings: BrandSettings = {
  colorPrimary: "#7438ed",
  colorSecondary: "#12bfa8",
  colorNavy: "#101936",
  logoLight: "/images/logo-light.svg",
  logoDark: "/images/logo-dark.svg",
  logoWhite: "/images/logo-white.svg",
  logoBlack: "/images/logo-black.svg",
  favicon: "/favicon.svg",
  fontHeading: "Manrope",
  fontBody: "DM Sans",
};

export const headingFontOptions = [
  "Manrope",
  "DM Sans",
  "Inter",
  "Poppins",
  "Montserrat",
  "Roboto",
  "Space Grotesk",
  "Playfair Display",
];

export const bodyFontOptions = [
  "DM Sans",
  "Manrope",
  "Inter",
  "Poppins",
  "Montserrat",
  "Roboto",
  "Space Grotesk",
];
