(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let frame = 0;
  let position = window.scrollY;
  let destination = position;
  let previousTime = 0;
  let direction = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    direction = 0;
    root.classList.remove("is-wheel-scrolling");
  }

  function tick(time) {
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16.67;
    previousTime = time;
    const limit = Math.max(0, root.scrollHeight - window.innerHeight);
    destination = Math.max(0, Math.min(destination, limit));
    // Time-based easing keeps the same feel on 60 Hz and high-refresh screens.
    position += (destination - position) * (1 - Math.exp(-elapsed / 160));
    if (Math.abs(destination - position) < 0.5) {
      window.scrollTo({ top: destination, behavior: "instant" });
      stop();
      return;
    }
    window.scrollTo({ top: position, behavior: "instant" });
    frame = requestAnimationFrame(tick);
  }

  function hasNativeScrollTarget(target, delta) {
    if (!(target instanceof Element)) return false;
    if (target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) return true;
    for (let node = target; node && node !== document.body; node = node.parentElement) {
      if (!/(auto|scroll)/.test(getComputedStyle(node).overflowY)) continue;
      const remaining = node.scrollHeight - node.clientHeight;
      if (remaining > 0 && (delta < 0 ? node.scrollTop > 0 : node.scrollTop < remaining - 1)) return true;
    }
    return false;
  }

  window.addEventListener("wheel", (event) => {
    if (event.defaultPrevented || !event.cancelable || reducedMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      stop();
      return;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta = event.deltaY * unit;
    if (!delta) return;
    if (hasNativeScrollTarget(event.target, delta)) { stop(); return; }
    const limit = Math.max(0, root.scrollHeight - window.innerHeight);
    if (!limit) return;
    event.preventDefault();
    const nextDirection = Math.sign(delta);
    if (!frame || nextDirection !== direction) {
      position = window.scrollY;
      destination = position;
    }
    direction = nextDirection;
    // Soften wheel distance and limit accumulated momentum after rapid input.
    destination = Math.max(0, Math.min(limit,
      Math.max(position - 600, Math.min(position + 600, destination + delta * 0.8))));
    if (!frame) {
      previousTime = 0;
      root.classList.add("is-wheel-scrolling");
      frame = requestAnimationFrame(tick);
    }
  }, { passive: false });

  // Native navigation and deliberate user input always take over immediately.
  window.addEventListener("pointerdown", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("resize", stop);
  window.addEventListener("pagehide", stop);
  document.addEventListener("click", stop, true);
  document.addEventListener("focusin", stop);
  document.addEventListener("visibilitychange", stop);
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab", "Escape"].includes(event.key)) stop();
  });
  reducedMotion.addEventListener("change", stop);
})();
