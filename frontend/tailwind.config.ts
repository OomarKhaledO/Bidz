import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F6F3EC",
        paper: "#FBF9F5",
        sand: "#EFEAE0",
        stone: "#EAE4D8",
        line: "#DCD6CA",
        ink: "#1A1917",
        muted: "#5E5A52",
        emerald: "#159A6E",
        amber: "#E7A11A",
        clay: "#C85A28",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["'Plus Jakarta Sans'", "Inter", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "2px" },
    },
  },
  plugins: [],
};

export default config;
