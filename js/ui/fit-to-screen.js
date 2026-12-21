const WIDEST_PHONE = 600;
const DESKTOP_LAYOUT_RATIO = 1.3;
const RESIZE_SETTLE_MS = 150;

let zoomedViewport = null;

export const viewportSize = () => zoomedViewport ?? { width: innerWidth, height: innerHeight };

export const ringSize = () => {
  const { width, height } = viewportSize();
  return Math.max(208, Math.min(width * 0.68, height * 0.36, 300));
};

function physicalScreenWidth() {
  const isLandscape = innerWidth > innerHeight;
  const screenIsLandscape = screen.width > screen.height;
  return isLandscape === screenIsLandscape ? screen.width : screen.height;
}

function fit() {
  const root = document.documentElement;
  root.style.zoom = '';
  root.style.removeProperty('--app-h');
  root.style.removeProperty('--ring');
  zoomedViewport = null;
  const isTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const screenWidth = physicalScreenWidth();
  const ratio = innerWidth / screenWidth;
  if (!isTouch || !screenWidth || screenWidth >= WIDEST_PHONE || ratio <= DESKTOP_LAYOUT_RATIO) return;
  zoomedViewport = { width: screenWidth, height: innerHeight / ratio };
  root.style.zoom = String(ratio);
  root.style.setProperty('--app-h', `${zoomedViewport.height}px`);
  root.style.setProperty('--ring', `${Math.round(ringSize())}px`);
}

export function fitToScreen(onWidthChange) {
  fit();
  let timer = null;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const widthBefore = zoomedViewport?.width ?? 0;
      fit();
      if ((zoomedViewport?.width ?? 0) !== widthBefore) onWidthChange();
    }, RESIZE_SETTLE_MS);
  });
}
