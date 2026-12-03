const localHttp = process.env.LOTTO_LOCAL_HTTP === '1';

module.exports = {
  name: 'Lotto Lens',
  slug: 'lotto-lens',
  version: '1.0.0',
  orientation: 'portrait',
  platforms: ['android', 'ios'],
  ios: {
    bundleIdentifier: 'za.co.lottolens.app',
    infoPlist: localHttp ? {
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
      NSLocalNetworkUsageDescription: 'Connect to your local lottery results service.',
    } : {},
  },
  android: {
    package: 'za.co.lottolens.app',
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  plugins: [
    ['expo-camera', {
      cameraPermission: 'Allow Lotto Lens to read your printed ticket numbers.',
      recordAudioAndroid: false,
      barcodeScannerEnabled: false,
    }],
    ['expo-image-picker', {
      photosPermission: 'Allow Lotto Lens to read numbers from a ticket photo.',
      microphonePermission: false,
    }],
    ['expo-build-properties', { android: { usesCleartextTraffic: localHttp } }],
  ],
};
