import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import notes from './scripts/notes.js';

export default defineConfig({
	// See src/jsx/jsx-runtime.js.
	plugins: [react({ jsxImportSource: '/src/jsx' }), notes()],
	build: { outDir: 'build', emptyOutDir: true },
	// The day the site was built. See useToday in src/terms.js.
	define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
});
