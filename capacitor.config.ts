import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.crystalrose.englishacademy',
  appName: "Ti's Elsa English",
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FFF0F6',
  },
};

export default config;
