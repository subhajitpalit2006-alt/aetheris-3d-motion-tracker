export interface CameraStartResult {
  stream: MediaStream;
}

class CameraService {
  private currentStream: MediaStream | null = null;

  public async requestCamera(): Promise<CameraStartResult> {
    this.stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('UNSUPPORTED: MediaDevices API is not supported in this browser or context (requires HTTPS).');
    }

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30, max: 60 },
        facingMode: 'user',
      },
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.currentStream = stream;
      return { stream };
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        throw new Error('PERMISSION_DENIED');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        throw new Error('NO_CAMERA_FOUND');
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        throw new Error('CAMERA_IN_USE');
      } else {
        throw new Error(`CAMERA_ERROR: ${error.message || 'Unknown camera error'}`);
      }
    }
  }

  public getStream(): MediaStream | null {
    return this.currentStream;
  }

  public stopCamera(): void {
    if (this.currentStream) {
      this.currentStream.getTracks().forEach((track) => {
        track.stop();
      });
      this.currentStream = null;
    }
  }
}

export const cameraService = new CameraService();
