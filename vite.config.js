import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
	plugins: [react()],
	build: { outDir: 'build', emptyOutDir: true },
	// The day the site was built. See useToday in src/terms.js.
	define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
});
