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
        inter: ["Inter_400Regular"],
        "inter-medium": ["Inter_500Medium"],
        "inter-semibold": ["Inter_600SemiBold"],
        "inter-bold": ["Inter_700Bold"],
      },
    },
  },
  plugins: [],
};
