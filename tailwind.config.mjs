export default {
  content: ['./src/**/*.{astro,html,js,mjs,ts}'],
  theme: { extend: {
    colors: {
      primary: 'var(--primary)', secondary: 'var(--secondary)', accent: 'var(--accent)',
      surface: 'var(--surface)', mint: 'var(--surfaceMint)', card: 'var(--card)',
      line: 'var(--border)', ink: 'var(--text)', muted: 'var(--mutedText)'
    },
    borderRadius: { brand: 'var(--radius)' }, fontFamily: { sans: ['var(--font)'] }
  } },
  plugins: []
};
