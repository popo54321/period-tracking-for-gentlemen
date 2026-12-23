const LONG_PRESS_MS = 500;
const AFTER_LONG_PRESS_MS = 400;
const MOVEMENT_THAT_CANCELS_A_PRESS = 4;
const HORIZONTAL_DOMINANCE = 1.5;
let clicksIgnoredUntil = 0;

export const ignoreClicksFor = (ms) => { clicksIgnoredUntil = Math.max(clicksIgnoredUntil, performance.now() + ms); };
export const clicksAreIgnored = () => performance.now() < clicksIgnoredUntil;

export function onHorizontalSwipe(element, minimumDistance, onSwipe) {
  let startX = 0;
  let startY = 0;
  element.addEventListener('touchstart', (event) => {
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });
  element.addEventListener('touchend', (event) => {
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > minimumDistance && Math.abs(dx) > Math.abs(dy) * HORIZONTAL_DOMINANCE) onSwipe(dx < 0 ? 1 : -1);
  }, { passive: true });
}

export function onLongPress(container, selector, onPress) {
  let timer = null;
  let pressed = null;
  const cancel = () => { clearTimeout(timer); pressed = null; };
  container.addEventListener('pointerdown', (event) => {
    const target = event.target.closest(selector);
    if (!target) return;
    pressed = target;
    timer = setTimeout(() => {
      pressed = null;
      document.addEventListener('pointerup', () => ignoreClicksFor(AFTER_LONG_PRESS_MS), { once: true, capture: true });
      onPress(target);
    }, LONG_PRESS_MS);
  });
  container.addEventListener('pointerup', cancel);
  container.addEventListener('pointercancel', cancel);
  container.addEventListener('pointermove', (event) => {
    const moved = Math.abs(event.movementX) > MOVEMENT_THAT_CANCELS_A_PRESS || Math.abs(event.movementY) > MOVEMENT_THAT_CANCELS_A_PRESS;
    if (pressed && moved) cancel();
  });
  container.addEventListener('contextmenu', (event) => event.preventDefault());
}
