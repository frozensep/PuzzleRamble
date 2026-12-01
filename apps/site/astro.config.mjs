import { defineConfig } from 'astro/config';

const site = process.env.ASTRO_SITE?.trim();

export default defineConfig({
  ...(site ? { site } : {}),
  output: 'static',
  build: {
    format: 'directory',
  },
  vite: {
    worker: {
      format: 'es',
    },
  },
});
