import { launchCamera, launchImageLibrary, CameraOptions, ImageLibraryOptions, Asset, ImagePickerResponse } from 'react-native-image-picker';

type PhotoResult = {
  uri: string;
  fileName: string;
  fileSize: number;
  type: string;
  width?: number;
  height?: number;
} | null;

/**
 * Camera service for photo capture during field observations.
 * Uses react-native-image-picker for camera and gallery access.
 * Permission errors are surfaced through the response errorCode.
 */
export class CameraService {
  /**
   * Captures a photo using the device camera.
   * Returns null if the user cancels or an error occurs.
   */
  static async capturePhoto(options: Partial<CameraOptions> = {}): Promise<PhotoResult> {
    return new Promise((resolve) => {
      const defaultOptions: CameraOptions = {
        mediaType: 'photo' as const,
        maxWidth: 1920,
        maxHeight: 1920,
        quality: 0.8,
        ...options,
      };

      launchCamera(defaultOptions, (response: ImagePickerResponse) => {
        if (response.didCancel) {
          resolve(null);
          return;
        }
        if (response.errorCode) {
          resolve(null);
          return;
        }
        if (!response.assets || response.assets.length === 0) {
          resolve(null);
          return;
        }

        const asset = response.assets[0];
        resolve({
          uri: asset.uri ?? '',
          fileName: asset.fileName ?? 'photo.jpg',
          fileSize: asset.fileSize ?? 0,
          type: asset.type ?? 'image/jpeg',
          width: asset.width,
          height: asset.height,
        });
      });
    });
  }

  /**
   * Picks a photo from the device gallery.
   * Returns null if the user cancels or an error occurs.
   */
  static async pickPhoto(options: Partial<ImageLibraryOptions> = {}): Promise<PhotoResult> {
    return new Promise((resolve) => {
      const defaultOptions: ImageLibraryOptions = {
        mediaType: 'photo' as const,
        maxWidth: 1920,
        maxHeight: 1920,
        quality: 0.8,
        ...options,
      };

      launchImageLibrary(defaultOptions, (response: ImagePickerResponse) => {
        if (response.didCancel) {
          resolve(null);
          return;
        }
        if (response.errorCode) {
          resolve(null);
          return;
        }
        if (!response.assets || response.assets.length === 0) {
          resolve(null);
          return;
        }

        const asset = response.assets[0];
        resolve({
          uri: asset.uri ?? '',
          fileName: asset.fileName ?? 'photo.jpg',
          fileSize: asset.fileSize ?? 0,
          type: asset.type ?? 'image/jpeg',
          width: asset.width,
          height: asset.height,
        });
      });
    });
  }
}

export type { PhotoResult };
