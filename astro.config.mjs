import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import { readFileSync } from 'node:fs';
const config = JSON.parse(readFileSync(new URL('./src/data/site_config.json', import.meta.url), 'utf8'));
const site = config.site.baseUrl || (config.site.domain ? `https://${config.site.domain}` : undefined);
export default defineConfig({ output: 'static', base: '/', trailingSlash: 'always', ...(site ? { site } : {}), integrations: [tailwind()] });
