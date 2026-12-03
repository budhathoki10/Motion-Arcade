export function cameraError(error: unknown) {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Camera permission was denied. Allow camera access in your browser site settings, then retry.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return 'No matching camera is available. Connect a webcam or choose another camera in Settings.';
  if (name === 'NotReadableError')
    return 'Camera is busy or disconnected. Close other camera apps, reconnect it, then retry.';
  return error instanceof Error
    ? error.message
    : 'Camera could not start. Check camera permissions and retry.';
}
export class CameraManager {
  stream: MediaStream | null = null;
  private generation = 0;
  private video: HTMLVideoElement | null = null;
  private removeListeners: (() => void)[] = [];
  async start(video: HTMLVideoElement, deviceId = '', onDisconnect = () => {}) {
    this.stop();
    const generation = this.generation;
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error(
        'Camera access requires HTTPS or localhost and a browser supporting getUserMedia.',
      );
    // get the camera stream with the specified deviceId, or the default camera if no deviceId is provided
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 60 },
        facingMode: 'user',
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      },
    });
    if (generation !== this.generation) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.stream = stream;
    this.video = video;
    stream.getVideoTracks().forEach((t) => {
      t.addEventListener('ended', onDisconnect, { once: true });
      this.removeListeners.push(() => t.removeEventListener('ended', onDisconnect));
    });
    video.srcObject = stream;
    try {
      await video.play();
    } catch (e) {
      if (generation === this.generation) this.stop();
      throw e;
    }
    return generation === this.generation;
  }
  stop() {
    this.generation++;
    this.removeListeners.forEach((remove) => remove());
    this.removeListeners = [];
    if (this.video?.srcObject === this.stream) this.video.srcObject = null;
    this.video = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
