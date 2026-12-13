import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

function createBuildId(): string {
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const rand = crypto.randomBytes(3).toString('hex');
  return `${stamp}-${rand}`;
}

function runaVersionManifestPlugin(buildId: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'runa-version-manifest',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    closeBundle() {
      const targetDir = path.resolve(__dirname, outDir);
      if (!fs.existsSync(targetDir)) return;
      const manifest = {
        buildId,
        builtAt: new Date().toISOString(),
      };
      fs.writeFileSync(
        path.join(targetDir, 'version.json'),
        JSON.stringify(manifest, null, 2),
        'utf-8'
      );
    },
  };
}

export default defineConfig(() => {
  const buildId = createBuildId();

  return {
    plugins: [react(), runaVersionManifestPlugin(buildId)],
    define: {
      __RUNA_BUILD_ID__: JSON.stringify(buildId),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './'),
      },
    },
    server: {
      port: 3000,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 2000,
    },
  };
});
