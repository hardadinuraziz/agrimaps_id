import { NativeModules, Platform } from 'react-native';

type DeviceModule = {
  isOnline: () => Promise<boolean>;
  getDeviceInfo: () => Promise<{
    manufacturer: string;
    model: string;
    androidVersion: string;
    sdkInt: number;
    appVersion: string;
  }>;
  getNetworkType: () => Promise<'wifi' | 'mobile' | 'ethernet' | 'other' | 'none'>;
};

const LINKING_ERROR =
  'AgriMapDeviceModule is not available. Verify the native module is linked and rebuilt.';

const AgriMapDevice: DeviceModule | null =
  Platform.OS === 'android'
    ? (NativeModules.AgriMapDeviceModule as DeviceModule | null)
    : null;

const DeviceBridge = {
  isNative: Boolean(AgriMapDevice),

  async isOnline(): Promise<boolean> {
    if (AgriMapDevice) {
      return AgriMapDevice.isOnline();
    }
    return true;
  },

  async getDeviceInfo() {
    if (AgriMapDevice) {
      return AgriMapDevice.getDeviceInfo();
    }
    return {
      manufacturer: 'unknown',
      model: 'unknown',
      androidVersion: 'unknown',
      sdkInt: 0,
      appVersion: '0.1.0',
    };
  },

  async getNetworkType() {
    if (AgriMapDevice) {
      return AgriMapDevice.getNetworkType();
    }
    return 'none' as const;
  },

  getNativeError(): string {
    return LINKING_ERROR;
  },
};

export default DeviceBridge;
