const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');

/**
 * Metro configuration for AgriMap AI mobile.
 * Expo-compatible with NativeWind styling.
 * https://reactnative.dev/docs/metro
 */
const config = {
  resolver: {
    // Allow importing shared workspace packages.
    extraNodeModules: {
      '@agrimap/shared': `${__dirname}/../../packages/shared/src`,
    },
  },
  watchFolders: [
    // Watch the shared workspace package for changes.
    `${__dirname}/../../packages/shared`,
  ],
};

module.exports = withNativeWind(mergeConfig(getDefaultConfig(__dirname), config), { input: './global.css' });
