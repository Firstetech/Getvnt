"use strict";

const content = [
  "./src/**/*.{js,ts,jsx,tsx}",
  "./src/components/**/*.{js,ts,jsx,tsx}",
  "./src/app/**/*.{js,ts,jsx,tsx}",
];

const theme = {
  extend: {
    fontFamily: {
      sans: ['DM Sans', 'Arial', 'sans-serif'],
      heading: ['Manrope', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    colors: {
      purple: {
        DEFAULT: "#8a68ff",
        foreground: "#ffffff",
        50: "#f5f0ff",
        100: "#e9e7f1",
        200: "#d5d0ff",
        300: "#b8a4ff",
        400: "#a48cff",
        500: "#8a68ff",
        600: "#7438ed",
        700: "#602ed6",
        800: "#4d24b8",
        900: "#3a1b96",
      },
      teal: {
        DEFAULT: "#12bfa8",
        50: "#e8fbf5",
        100: "#c9f7f0",
        200: "#9af0e6",
        300: "#61e7da",
        400: "#31ddb2",
        500: "#12bfa8",
        600: "#0fa58e",
        700: "#0c8574",
        800: "#0a6759",
        900: "#074940",
      },
    },
    borderRadius: {
      lg: "1rem",
      md: "0.75rem",
      sm: "0.5rem",
    },
    boxShadow: {
      "soft": "0 2px 8px -4px rgba(0, 0, 0, 0.1), 0 4px 16px -4px rgba(0, 0, 0, 0.05)",
      "accent": "0 8px 24px -4px rgba(130, 59, 237, 0.25), 0 4px 8px -2px rgba(130, 59, 237, 0.1)",
    },
  },
};

export default {
  darkMode: ["class"],
  content,
  theme,
  plugins: [],
};