import { NativeModules } from 'react-native';

const { LocationModule } = NativeModules;

export const Location = {
  getCurrentLocation: (): Promise<{ latitude: number; longitude: number }> =>
    LocationModule.getCurrentLocation(),
};
