import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.flockledger.app',
  appName: 'FlockLedger',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
