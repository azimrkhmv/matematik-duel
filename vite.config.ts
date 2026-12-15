import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Smart screens often run an old Chrome (PRD 9.4).
export default defineConfig({
  plugins: [react()],
  build: { target: 'chrome80', cssTarget: 'chrome80' },
});
