import { CapacitorConfig } from '@capacitor/cli';
import { SITE_URL } from './src/site-url.mjs';

const config: CapacitorConfig = {
  appId: 'com.fullap.app',
  appName: 'Fullap',
  server: {
    url: SITE_URL,
    cleartext: false
  }
};

export default config;
