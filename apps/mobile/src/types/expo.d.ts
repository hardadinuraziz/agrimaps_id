/// <reference types="expo/modules" />

declare module 'expo-constants' {
  export const expoConfig: {
    extra: {
      apiUrl?: string;
      environment?: string;
      eas?: { projectId?: string };
    };
    owner?: string;
    runtimeVersion?: string;
    name?: string;
    slug?: string;
    version?: string;
  };
  export const manifest: any;
}

declare module 'expo-device' {
  export const deviceId: string;
  export const model: string;
  export const osName: string;
  export const osVersion: string;
  export const brand: string;
  export const totalMemory: number;
  export const platform: 'ios' | 'android' | 'web' | 'native';
}
