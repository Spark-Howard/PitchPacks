export function bindPackTear(button, open, unlockSound) {
  const seam = button.querySelector('.tear-pack-seal');
  let pointer = null;
  let suppressClick = false;

  function reset() {
    pointer = null;
    button.classList.remove('is-tearing');
    button.style.removeProperty('--tear');
  }

  function measure(event) {
    const { left, top, width, bottom } = seam.getBoundingClientRect();
    return {
      fraction: (event.clientX - left) / width,
      onSeal: event.clientY >= top - 9 && event.clientY <= bottom + 9,
    };
  }

  function start(event, pressed) {
    if (!event.isPrimary || button.disabled || button.classList.contains('is-torn')) return;
    const { fraction, onSeal } = measure(event);
    if (onSeal && fraction <= .32) {
      pointer = { id: event.pointerId, x: event.clientX, pressed };
      button.classList.add('is-tearing');
    }
  }

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    reset();
    start(event, true);
    if (pointer) button.setPointerCapture(event.pointerId);
  });

  button.addEventListener('pointermove', event => {
    if (!event.isPrimary || button.disabled) return;
    if (!pointer && event.pointerType === 'mouse' && !event.buttons) start(event, false);
    if (pointer?.id !== event.pointerId) return;
    if (pointer.complete) return;

    const { fraction, onSeal } = measure(event);
    if (pointer.pressed && Math.abs(event.clientX - pointer.x) > 15) suppressClick = true;
    if (!onSeal) {
      reset();
      return;
    }
    const progress = Math.max(0, Math.min(1, fraction / .87));
    button.style.setProperty('--tear', progress);
    if (progress < 1) return;
    if (pointer.pressed) suppressClick = true;
    reset();
    if (event.pointerType !== 'touch') open(button);
    else {
      // Finish on release so touch browsers can unlock sound during the same gesture.
      pointer = { id: event.pointerId, complete: true };
      button.classList.add('is-tearing');
      button.style.setProperty('--tear', '1');
    }
  });

  button.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const complete = pointer.complete;
    reset();
    if (complete) {
      unlockSound();
      open(button);
    }
  });

  button.addEventListener('pointerleave', () => {
    if (!pointer?.pressed && !pointer?.complete) reset();
  });
  button.addEventListener('pointercancel', reset);
  button.addEventListener('lostpointercapture', reset);
  button.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) {
      event.stopPropagation();
      suppressClick = false;
    }
  });
}
