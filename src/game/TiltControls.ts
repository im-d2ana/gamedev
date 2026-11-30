import * as config from './GameConfig';

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function isMobileDevice(): boolean {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) <= 900;
  return coarsePointer && (smallViewport || window.innerWidth < window.innerHeight);
}

export class TiltControls {
  private smoothedTilt = 0;
  private listening = false;
  private permissionGranted = false;

  get hasPermission(): boolean {
    return this.permissionGranted;
  }

  async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      this.permissionGranted = false;
      return false;
    }

    const orientationEvent =
      window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;

    if (typeof orientationEvent.requestPermission === 'function') {
      try {
        const result = await orientationEvent.requestPermission();
        this.permissionGranted = result === 'granted';
      } catch {
        this.permissionGranted = false;
      }
      return this.permissionGranted;
    }

    this.permissionGranted = true;
    return true;
  }

  start(): void {
    if (this.listening || !this.permissionGranted) {
      return;
    }
    this.smoothedTilt = 0;
    this.listening = true;
    window.addEventListener('deviceorientation', this.handleOrientation);
  }

  stop(): void {
    if (!this.listening) {
      return;
    }
    this.listening = false;
    window.removeEventListener('deviceorientation', this.handleOrientation);
  }

  // возвращает направление движения от -1 до 1 пропорционально наклону
  getDirection(): number {
    const absTilt = Math.abs(this.smoothedTilt);
    if (absTilt <= config.TILT_DEADZONE_DEG) {
      return 0;
    }

    const normalized = Math.min(
      (absTilt - config.TILT_DEADZONE_DEG) /
        (config.TILT_MAX_ANGLE_DEG - config.TILT_DEADZONE_DEG),
      1,
    );

    return Math.sign(this.smoothedTilt) * normalized;
  }

  private readonly handleOrientation = (event: DeviceOrientationEvent): void => {
    const rawTilt = this.extractHorizontalTilt(event);
    if (rawTilt === null) {
      return;
    }

    this.smoothedTilt += (rawTilt - this.smoothedTilt) * config.TILT_SMOOTHING;
  };

  private extractHorizontalTilt(event: DeviceOrientationEvent): number | null {
    const gamma = event.gamma;
    const beta = event.beta;
    if (gamma === null && beta === null) {
      return null;
    }

    const angle = window.screen.orientation?.angle ?? 0;
    if (angle === 90) {
      return beta;
    }
    if (angle === -90 || angle === 270) {
      return beta !== null ? -beta : null;
    }
    if (angle === 180) {
      return gamma !== null ? -gamma : null;
    }

    return gamma;
  }
}