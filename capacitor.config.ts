import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'site.rawbyte.flockledger',
  appName: 'flockledger-1',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
