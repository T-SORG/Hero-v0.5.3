export interface LocalPoint {
  x: number;
  y: number;
}

/**
 * Detects touch-first phones and tablets so desktop browsers keep landscape layout
 * while mobile phones and tablets always stay in portrait orientation.
 */
export function isTouchPortraitDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const coarseNoHover =
    window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches ?? false;
  const anyCoarse =
    window.matchMedia?.('(any-pointer: coarse)')?.matches ?? false;
  const anyFine =
    window.matchMedia?.('(any-pointer: fine)')?.matches ?? false;

  const ua = navigator.userAgent || '';
  const mobileOrTabletUa =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet/i.test(
      ua
    ) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);

  const maxDim = Math.max(window.innerWidth, window.innerHeight);
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const withinMobileTabletBounds = maxDim <= 1440 && minDim <= 1120;

  if (coarseNoHover || (anyCoarse && !anyFine)) {
    return withinMobileTabletBounds;
  }

  if (mobileOrTabletUa && (navigator.maxTouchPoints || 0) > 0) {
    return withinMobileTabletBounds;
  }

  return false;
}

export function isCssPortraitRotated(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('portrait-lock-rotated')
  );
}

/**
 * Attempts native Screen Orientation API lock (supported in Android Chrome fullscreen / PWA)
 * and falls back cleanly without throwing on browsers that block programmatic lock.
 */
export function tryNativePortraitLock(): void {
  if (typeof screen === 'undefined' || !isTouchPortraitDevice()) return;
  const orientation = screen.orientation as
    | (ScreenOrientation & { lock?: (o: string) => Promise<void> })
    | undefined;
  if (orientation && typeof orientation.lock === 'function') {
    orientation.lock('portrait-primary').catch(() => {
      // Ignored safely when browser/iframe/iOS denies native lock; CSS portrait lock handles it.
    });
  }
}

/**
 * Synchronizes `html.portrait-lock-rotated` so touch mobile/tablet devices held horizontally
 * automatically render locked in vertical portrait orientation without affecting desktop mice.
 */
export function syncPortraitViewportLock(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  const touchDevice = isTouchPortraitDevice();
  const shouldRotate = touchDevice && window.innerWidth > window.innerHeight;
  const root = document.documentElement;
  root.classList.toggle('portrait-device', touchDevice);
  root.classList.toggle('portrait-lock-rotated', shouldRotate);
  tryNativePortraitLock();
  return shouldRotate;
}

/**
 * Converts browser viewport `clientX` / `clientY` coordinates into `#root` local coordinates
 * when `#root` is CSS-rotated `-90deg` to enforce portrait mode on landscape touch viewports.
 */
export function toLocalClientPoint(clientX: number, clientY: number): LocalPoint {
  if (!isCssPortraitRotated()) {
    return { x: clientX, y: clientY };
  }
  return {
    x: window.innerHeight - clientY,
    y: clientX,
  };
}

/**
 * Computes an element center inside a container in local (unrotated) canvas/DOM coordinates.
 */
export function measureRelativeCenter(
  container: HTMLElement,
  el: HTMLElement,
  yRatio = 0.55
): { x: number; y: number; size: number } {
  const cRect = container.getBoundingClientRect();
  const uRect = el.getBoundingClientRect();

  if (!isCssPortraitRotated()) {
    return {
      x: uRect.left - cRect.left + uRect.width * 0.5,
      y: uRect.top - cRect.top + uRect.height * yRatio,
      size: Math.max(44, Math.min(uRect.width, uRect.height)),
    };
  }

  return {
    x: cRect.bottom - (uRect.top + uRect.height * 0.5),
    y: uRect.left + uRect.width * yRatio - cRect.left,
    size: Math.max(44, Math.min(uRect.width, uRect.height)),
  };
}
