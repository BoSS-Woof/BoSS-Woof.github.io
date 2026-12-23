export default {
  content: ['./src/**/*.{astro,html,js,mjs,ts}'],
  theme: { extend: {
    colors: {
      primary: 'var(--primary)', secondary: 'var(--secondary)', accent: 'var(--accent)',
      surface: 'var(--surface)', surfaceTint: 'var(--surfaceTint)', ink: 'var(--text)', muted: 'var(--mutedText)', strong: 'var(--strong)', heroInk: 'var(--heroInk)', line: 'var(--line)', lineSoft: 'var(--lineSoft)'
    },
    borderRadius: { brand: 'var(--radius)' }, fontFamily: { sans: ['var(--font)'] }
  } },
  plugins: []
};
