import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

const DEFAULT_SITE_URL = 'https://dsa-tracker-xi-weld.vercel.app';

function seoBuildPlugin(env) {
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  const verificationToken = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
  let resolvedOutDir = 'dist';

  return {
    name: 'dsa-tracker-seo-plugin',
    configResolved(config) {
      resolvedOutDir = config.build.outDir || 'dist';
    },
    transformIndexHtml(html) {
      let next = siteUrl !== DEFAULT_SITE_URL
        ? html.replaceAll(DEFAULT_SITE_URL, siteUrl)
        : html;

      if (verificationToken && !next.includes('google-site-verification')) {
        next = next.replace(
          '</head>',
          `    <meta name="google-site-verification" content="${verificationToken.replace(/"/g, '&quot;')}" />\n  </head>`
        );
      }
      return next;
    },
    closeBundle() {
      if (siteUrl === DEFAULT_SITE_URL) return;
      for (const fileName of ['robots.txt', 'sitemap.xml']) {
        const target = path.resolve(resolvedOutDir, fileName);
        if (fs.existsSync(target)) {
          const content = fs.readFileSync(target, 'utf8').replaceAll(DEFAULT_SITE_URL, siteUrl);
          fs.writeFileSync(target, content, 'utf8');
        }
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), seoBuildPlugin(env)],
    server: {
      port: 5173,
      host: true,
      open: false,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            icons: ['lucide-react'],
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  };
});
