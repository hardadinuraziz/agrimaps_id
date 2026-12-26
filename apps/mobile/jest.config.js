module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@react-native-async-storage)/)',
    'node_modules/@react-native/js-polyfills/',
  ],
  moduleNameMapper: {
    '^@agrimap/shared$': '<rootDir>/../../packages/shared/src',
    '^@react-native/js-polyfills/error-guard$': '<rootDir>/__mocks__/error-guard.js',
    '^@react-native/js-polyfills/$': '<rootDir>/__mocks__/js-polyfills.js',
    '^react-native-sqlite-storage$': '<rootDir>/__mocks__/react-native-sqlite-storage.js',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  roots: ['<rootDir>'],
  moduleDirectories: ['node_modules', '<rootDir>/src', '<rootDir>'],
};
