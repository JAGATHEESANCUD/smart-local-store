import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nearsave.seller',
  appName: 'NearSave Seller',
  webDir: 'www',
  server: {
    url: 'https://smart-local-store.fifthdimensions.online/seller-app',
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
