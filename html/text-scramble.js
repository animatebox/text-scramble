/**
 * AnimateBox.dev — Text Scramble (HTML/JS)
 * https://animatebox.dev
 *
 * Decode-style character scramble driven by GSAP ticker + ScrollTrigger.
 * Settles into the final string on scroll enter; optional hover replay.
 *
 * © AnimateBox.dev — free / licensed use per product terms.
 */

/* Classic script — expects window.gsap + ScrollTrigger (file:// safe). */
const gsap = globalThis.gsap;
const ScrollTrigger = globalThis.ScrollTrigger;
if (!gsap) {
  throw new Error(
    "createTextScramble: window.gsap missing — load ../vendor/gsap/dist/gsap.min.js first",
  );
}
if (!ScrollTrigger) {
  throw new Error(
    "createTextScramble: window.ScrollTrigger missing — load ../vendor/gsap/dist/ScrollTrigger.min.js after gsap.min.js",
  );
}
gsap.registerPlugin(ScrollTrigger);

const DEFAULT_CHARS =
  "!<>-_\\/[]{}—=+*^?#________ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const DEFAULTS = {
  /** Final copy; falls back to element textContent / data-scramble-text */
  text: null,
  /** Scroll / first-play duration in seconds */
  duration: 1.2,
  /** Hover replay duration in seconds */
  hoverDuration: 0.9,
  /** Glyph pool for the scramble phase */
  chars: DEFAULT_CHARS,
  /** ScrollTrigger start */
  start: "top 90%",
  /** Fire once on enter (still allows hover replay) */
  once: true,
  /** Replay scramble on mouseenter */
  replayOnHover: true,
  /** Chance a mid-scramble glyph re-rolls each frame (0–1) */
  rumble: 0.28,
  /** Theme tokens applied as CSS variables */
  color: null,
  mutedColor: null,
  background: null,
};

/**
 * Characters that stay fixed so layout does not jump.
 * @param {string} ch
 */
function isStableChar(ch) {
  return /\s/.test(ch) || ch === "," || ch === "." || ch === "·" || ch === "•";
}

/**
 * @param {HTMLElement} root
 * @param {typeof DEFAULTS} opts
 */
function applyTheme(root, opts) {
  if (opts.color) root.style.setProperty("--ab-ts-color", opts.color);
  if (opts.mutedColor) root.style.setProperty("--ab-ts-muted", opts.mutedColor);
  if (opts.background) root.style.setProperty("--ab-ts-bg", opts.background);
}

/**
 * Resolve the final string from options / dataset / textContent.
 * @param {HTMLElement} root
 * @param {typeof DEFAULTS} opts
 */
function resolveFinalText(root, opts) {
  if (typeof opts.text === "string" && opts.text.length) return opts.text;
  if (root.dataset.scrambleText) return root.dataset.scrambleText;
  return (root.textContent || "").replace(/\s+/g, " ").trim();
}

/**
 * @param {HTMLElement | string} target
 * @param {Partial<typeof DEFAULTS>} options
 * @returns {{ destroy: () => void; setOptions: (next: object) => void; scramble: (duration?: number) => void; refresh: () => void }}
 */
function createTextScramble(target, options = {}) {
  const root =
    typeof target === "string" ? document.querySelector(target) : target;
  if (!root) throw new Error("createTextScramble: root element not found");

  const opts = { ...DEFAULTS, ...options };
  let destroyed = false;
  let scrambling = false;
  /** @type {(() => void) | null} */
  let tickerFn = null;
  /** @type {ScrollTrigger | null} */
  let trigger = null;
  /** @type {string} */
  let finalText = "";
  /** @type {((e: MouseEvent) => void) | null} */
  let onHover = null;

  root.classList.add("ab-text-scramble");
  root.dataset.animatebox = "text-scramble";
  root.dataset.abBrand = "AnimateBox.dev";

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  root.dataset.reduced = reducedMotion ? "true" : "false";

  const pickChar = () => {
    const pool = opts.chars || DEFAULT_CHARS;
    return pool[Math.floor(Math.random() * pool.length)] || "?";
  };

  function stopTicker() {
    if (tickerFn) {
      gsap.ticker.remove(tickerFn);
      tickerFn = null;
    }
    scrambling = false;
  }

  /**
   * Run one scramble cycle toward `finalText`.
   * @param {number} [duration]
   */
  function scramble(duration = opts.duration) {
    if (destroyed || scrambling) return;
    if (reducedMotion) {
      root.textContent = finalText;
      root.dataset.settled = "true";
      return;
    }
    if (!finalText.length) {
      root.textContent = "";
      root.dataset.settled = "true";
      return;
    }

    scrambling = true;
    root.dataset.settled = "false";

    const length = finalText.length;
    const fpsFactor = 60;
    /** @type {{ from: string; to: string; start: number; end: number; char: string }[]} */
    const queue = [];

    for (let i = 0; i < length; i++) {
      const start = Math.floor(Math.random() * (duration * 0.4) * fpsFactor);
      const end =
        start + Math.floor(Math.random() * (duration * 0.6) * fpsFactor) + 6;
      const ch = finalText[i];
      queue.push({ from: ch, to: ch, start, end, char: "" });
    }

    let frame = 0;

    const update = () => {
      if (destroyed) {
        stopTicker();
        return;
      }

      let output = "";
      let complete = 0;

      for (let i = 0; i < queue.length; i++) {
        const q = queue[i];
        if (frame >= q.end) {
          complete++;
          output += q.to;
        } else if (frame >= q.start) {
          if (isStableChar(q.to)) {
            output += q.to;
          } else {
            if (!q.char || Math.random() < opts.rumble) {
              q.char = pickChar();
            }
            output += q.char;
          }
        } else {
          output += q.from;
        }
      }

      root.textContent = output;

      if (complete === queue.length) {
        stopTicker();
        root.textContent = finalText;
        root.dataset.settled = "true";
      } else {
        frame++;
      }
    };

    tickerFn = update;
    gsap.ticker.add(update);
  }

  function teardownTrigger() {
    if (trigger) {
      trigger.kill();
      trigger = null;
    }
  }

  function teardownHover() {
    if (onHover) {
      root.removeEventListener("mouseenter", onHover);
      onHover = null;
    }
  }

  function build() {
    stopTicker();
    teardownTrigger();
    teardownHover();
    applyTheme(root, opts);

    finalText = resolveFinalText(root, opts);
    root.dataset.scrambleText = finalText;
    root.textContent = finalText;
    root.setAttribute("aria-label", finalText);

    if (reducedMotion) {
      root.dataset.settled = "true";
      return;
    }

    // Start from a scrambled look so the first settle is visible.
    root.textContent = finalText
      .split("")
      .map((ch) => (isStableChar(ch) ? ch : pickChar()))
      .join("");
    root.dataset.settled = "false";

    trigger = ScrollTrigger.create({
      trigger: root,
      start: opts.start,
      once: opts.once,
      onEnter: () => scramble(opts.duration),
    });

    if (opts.replayOnHover) {
      onHover = () => scramble(opts.hoverDuration);
      root.addEventListener("mouseenter", onHover);
    }
  }

  build();

  return {
    scramble(duration) {
      scramble(typeof duration === "number" ? duration : opts.duration);
    },
    setOptions(next = {}) {
      Object.assign(opts, next);
      build();
      ScrollTrigger.refresh();
    },
    refresh() {
      ScrollTrigger.refresh();
    },
    destroy() {
      destroyed = true;
      stopTicker();
      teardownTrigger();
      teardownHover();
      root.textContent = finalText;
      root.removeAttribute("aria-label");
      delete root.dataset.settled;
      delete root.dataset.reduced;
    },
  };
}

globalThis.createTextScramble = createTextScramble;
