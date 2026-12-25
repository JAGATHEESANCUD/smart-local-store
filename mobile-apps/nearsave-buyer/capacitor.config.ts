import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nearsave.buyer',
  appName: 'NearSave Buyer',
  webDir: 'www',
  server: {
    url: 'https://smart-local-store.fifthdimensions.online/buyer-app',
    cleartext: false,
    allowNavigation: ['smart-local-store.fifthdimensions.online'],
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0B1120',
  },
  ios: {
    backgroundColor: '#0B1120',
  },
};

export default config;
