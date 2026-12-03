import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Coque Android (APK) autour du build Angular « mobile ».
 * L’application appelle l’API publique définie par API_URL à la compilation
 * (src/environments/environment.mobile.ts) ; l’origine https://localhost
 * doit figurer dans CORS_ORIGINS côté backend (c’est le cas par défaut).
 */
const config: CapacitorConfig = {
  appId: 'com.immoagency.app',
  appName: 'IMMO Agency',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
