import { defineConfig } from 'astro/config';

const site = process.env.ASTRO_SITE?.trim();

export default defineConfig({
  ...(site ? { site } : {}),
  output: 'static',
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "base-uri 'none'",
        "object-src 'none'",
        "form-action 'none'",
        "img-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "worker-src 'self'",
      ],
      scriptDirective: { resources: ["'self'"] },
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
  build: {
    format: 'directory',
  },
  vite: {
    worker: {
      format: 'es',
    },
  },
});
