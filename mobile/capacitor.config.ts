import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dz.anrsh.daleelak',
  appName: 'دليلك الديني',
  webDir: 'www',
  bundledWebRuntime: false,
  server: {
    // Keep API requests on the existing Pages origin while the native shell is prototyped.
    url: 'https://android-mobile.dalilek-anrsh.pages.dev',
    cleartext: false,
    allowNavigation: ['dalilek-anrsh.pages.dev']
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#08283e'
  }
};

export default config;
