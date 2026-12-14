/** Design system: tokens semânticos via variáveis CSS (ver lib/theme.ts).
 *  Trocar de tema = trocar as variáveis, sem mexer nas classes. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        "surface-2": v("surface-2"),
        line: v("line"),
        primary: v("primary"),
        "primary-soft": v("primary-soft"),
        "primary-deep": v("primary-deep"),
        ink: v("ink"),
        muted: v("muted"),
        income: v("income"),
        expense: v("expense"),
        eu: v("eu"),
        esposa: v("esposa"),
      },
      borderRadius: {
        card: "28px",
        hero: "36px",
      },
      fontFamily: {
        sans: ["GoogleSans_400Regular"],
        "sans-medium": ["GoogleSans_500Medium"],
        "sans-semibold": ["GoogleSans_600SemiBold"],
        "sans-bold": ["GoogleSans_700Bold"],
      },
    },
  },
  plugins: [],
};
