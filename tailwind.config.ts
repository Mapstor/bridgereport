import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-barlow)', 'Barlow', 'system-ui', 'sans-serif'],
        cond: ['var(--font-barlow-cond)', 'Barlow Condensed', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Look D (DESIGN.md)
        ink: { DEFAULT: '#17212b', 2: '#3b4652', 3: '#4b5866' },
        pencil: '#c62828',
        rule: '#d9e0e7',
        // Custom colors from design system
        condition: {
          good: '#22c55e',     // green-500
          fair: '#eab308',     // yellow-500
          poor: '#ef4444',     // red-500
        },
      },
    },
  },
  plugins: [],
};

export default config;
