/*
  Shared motion helpers.
  In-page anchor navigation runs through a single eased
  scroll system defined below, which also moves focus,
  so no second handler may drive the same jump.
*/

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);


/*
  Hero portrait — hide the broken-image icon
  if the path ever goes missing.
*/

const portrait =
  document.querySelector(".hero-person img");


if (portrait) {

  portrait.addEventListener(
    "error",
    function() {

      this.style.opacity = "0";

    }
  );

}


/*
  Image fade-in.
  Images that are still in flight fade in instead of
  popping; already-cached images are left untouched so
  nothing ever starts hidden without JS finishing.
*/

(function initImageFade() {

  if (prefersReducedMotion.matches) return;

  const images = document.querySelectorAll(
    ".project-image img, .built-image img"
  );

  const ease = "cubic-bezier(0.16, 1, 0.3, 1)";

  images.forEach(function (img) {

    if (img.complete && img.naturalWidth > 0) return;

    img.style.opacity = "0";

    const reveal = function () {
      img.style.transition = "opacity 420ms " + ease;
      img.style.opacity = "1";
    };

    img.addEventListener("load", reveal, { once: true });
    img.addEventListener("error", reveal, { once: true });

  });

})();


/*
  Project cards behave like one big link to their
  primary ("Live Demo") action. Cards whose action is
  still a placeholder are left alone.
*/

(function initCardLinks() {

  const cards = document.querySelectorAll(
    ".project-card, .built-card"
  );

  cards.forEach(function (card) {

    const link = card.querySelector(
      ".project-actions a, .built-actions a"
    );

    const cover = card.querySelector(
      ".project-image, .built-image"
    );

    if (!link) return;

    const href = link.getAttribute("href") || "";

    if (!/^https?:\/\//i.test(href)) return;

    card.classList.add("is-clickable");

    card.addEventListener("click", function (event) {

      if (event.target.closest("a, button")) return;

      const selection = window.getSelection();

      if (selection && String(selection).length > 0) return;

      link.click();

    });

  });

})();


/*
  Fixed nav gains weight once the page moves.
  IntersectionObserver on a top sentinel, no scroll listeners.
*/

(function initNavState() {

  const nav = document.querySelector(".hero-nav");
  const sentinel = document.getElementById("topSentinel");

  if (!nav) return;
  if (!sentinel || !("IntersectionObserver" in window)) {
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      const entry = entries[0];
      nav.classList.toggle("is-scrolled", !entry.isIntersecting);
    },
    { root: null, threshold: 0 }
  );

  observer.observe(sentinel);

})();


/*
  About text — character split motion.
  Mirrors the Framer Text Motion "split" preset:
  character stagger, upward travel, and blur settling.
*/

(function initAboutTextMotion() {

  const text = document.querySelector(".about-text-motion");

  if (!text) return;

  const originalText = text.textContent.trim().replace(/\s+/g, " ");

  text.setAttribute("aria-label", originalText);
  text.setAttribute("aria-live", "off");

  let charIndex = 0;

  text.replaceChildren();

  originalText.split(" ").forEach(function (word, wordIndex, words) {

    const wordWrapper = document.createElement("span");
    wordWrapper.className = "about-motion-word";
    wordWrapper.setAttribute("aria-hidden", "true");

    Array.from(word).forEach(function (character) {

      const characterSpan = document.createElement("span");
      characterSpan.className = "about-motion-char";
      characterSpan.style.setProperty("--char-index", charIndex);
      characterSpan.textContent = character;
      wordWrapper.appendChild(characterSpan);
      charIndex += 1;

    });

    text.appendChild(wordWrapper);

    if (wordIndex < words.length - 1) {
      text.appendChild(document.createTextNode(" "));
    }

  });

  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
    text.classList.add("is-visible");
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          text.classList.add("is-visible");
          observer.unobserve(text);
        }
      });
    },
    {
      root: null,
      threshold: 0.35,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  observer.observe(text);

})();


/*
  Counter FX.
  Independent odometer digit wheels count once when the hero stats appear.
*/

(function initHeroCounters() {

  const counters = document.querySelectorAll(
    ".hero-counter, .hero-counter-inline"
  );

  if (!counters.length) return;

  const reducedMotion = prefersReducedMotion.matches;

  const buildCounter = function (counter) {

    const toValue = parseInt(counter.dataset.counterTo || "0", 10);
    const fromValue = parseInt(counter.dataset.counterFrom || "0", 10);
    const suffix = counter.dataset.counterSuffix || "";
    const isInline = counter.classList.contains("hero-counter-inline");
    const wheelClass = isInline
      ? "hero-counter-wheel-inline"
      : "hero-counter-wheel";

    const wheel = document.createElement("span");
    wheel.className = wheelClass;

    const track = document.createElement("span");
    track.className = "hero-counter-track";

    const countingUp = toValue >= fromValue;
    let digits = [];

    if (countingUp) {
      if (toValue >= fromValue) {
        for (let digit = fromValue; digit <= toValue; digit += 1) {
          digits.push(digit);
        }
      }
    } else {
      if (toValue <= fromValue) {
        for (let digit = fromValue; digit >= toValue; digit -= 1) {
          digits.push(digit);
        }
      }
    }

    digits.forEach(function (digit) {
      const digitNode = document.createElement("span");
      digitNode.className = "hero-counter-digit";
      digitNode.textContent = String(digit);
      track.appendChild(digitNode);
    });

    wheel.appendChild(track);
    counter.replaceChildren(wheel);

    if (suffix) {
      const suffixNode = document.createElement("span");
      suffixNode.className = "hero-counter-suffix";
      suffixNode.textContent = suffix;
      counter.appendChild(suffixNode);
    }

    counter.setAttribute(
      "aria-label",
      String(toValue) + suffix
    );

    const play = function () {
      if (reducedMotion) return;

      const digitHeight = wheel.getBoundingClientRect().height;
      const finalOffset = -(digits.length - 1) * digitHeight;

      wheel.classList.add("is-counting");
      requestAnimationFrame(function () {
        track.style.transform = "translateY(" + finalOffset + "px)";
      });
    };

    return play;

  };

  const players = Array.from(counters).map(buildCounter);

  if (reducedMotion || !("IntersectionObserver" in window)) {
    counters.forEach(function (counter) {
      const toValue = parseInt(counter.dataset.counterTo || "0", 10);
      const wheel = counter.querySelector(
        ".hero-counter-wheel, .hero-counter-wheel-inline"
      );

      if (!wheel) return;

      const track = wheel.querySelector(".hero-counter-track");
      const digits = track ? track.querySelectorAll(".hero-counter-digit") : [];
      const finalDigit = digits.length ? digits[digits.length - 1] : null;

      if (finalDigit) {
        track.replaceChildren(finalDigit);
        counter.setAttribute("aria-label", String(toValue));
      }
    });
    return;
  }

  const stats = document.querySelector(".hero-stats");

  if (!stats) return;

  const observer = new IntersectionObserver(
    function (entries) {
      if (!entries[0].isIntersecting) return;

      players.forEach(function (play) {
        play();
      });

      observer.disconnect();
    },
    {
      threshold: 0.35,
    }
  );

  observer.observe(stats);

})();


/*
  Preloader exit. The top scroll progress line
  was removed, along with its polling loop.
*/

(function initLuxuryChrome() {

  document.body.classList.add("lux-loading");

  const preloader = document.getElementById("luxPreloader");
  let exited = false;

  if (prefersReducedMotion.matches) {
    document.body.classList.remove("lux-loading");
    if (preloader) preloader.classList.add("is-done");
    return;
  }

  const exitPreloader = function () {
    if (exited) return;
    exited = true;

    if (!preloader) {
      document.body.classList.remove("lux-loading");
      return;
    }

    preloader.classList.add("is-exiting");

    window.setTimeout(function () {
      document.body.classList.remove("lux-loading");
      preloader.classList.add("is-done");
      preloader.remove();
    }, 750);
  };

  const holdTime = 1200;
  const beginExit = function () {
    window.setTimeout(exitPreloader, holdTime);
  };

  if (document.readyState === "complete") {
    beginExit();
  } else {
    window.addEventListener("load", beginExit, { once: true });
  }

  window.setTimeout(exitPreloader, 5000);

})();


/*
  Contact form
*/

const contactForm =
  document.getElementById("contactForm");

const formSuccess =
  document.getElementById("formSuccess");

const toastClose =
  document.getElementById("toastClose");


const formRules = [
  {
    id: "name",
    test: function (value) {
      return value.length > 0;
    },
    message: "Please tell me your name.",
  },
  {
    id: "email",
    test: function (value) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    },
    message: "That email address doesn't look right.",
  },
  {
    id: "subject",
    test: function (value) {
      return value.length > 0;
    },
    message: "Add a short subject.",
  },
  {
    id: "message",
    test: function (value) {
      return value.length > 0;
    },
    message: "Write a message before sending.",
  },
];


function setFieldError(input, message) {

  const group = input.closest(".form-group");
  const error = group ? group.querySelector(".field-error") : null;

  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");

  if (error) {
    error.textContent = message;
    error.classList.add("is-shown");
  }

}


function clearFieldError(input) {

  if (!input.classList.contains("is-invalid")) return;

  const group = input.closest(".form-group");
  const error = group ? group.querySelector(".field-error") : null;

  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");

  if (error) {
    error.textContent = "";
    error.classList.remove("is-shown");
  }

}


if (contactForm) {

  formRules.forEach(function (rule) {

    const input = document.getElementById(rule.id);

    if (!input) return;

    input.addEventListener("input", function () {
      clearFieldError(input);
    });

  });


  contactForm.addEventListener("submit", function (event) {

    event.preventDefault();

    let firstInvalid = null;

    formRules.forEach(function (rule) {

      const input = document.getElementById(rule.id);

      if (!input) return;

      const value = input.value.trim();

      clearFieldError(input);

      if (!rule.test(value)) {

        setFieldError(input, rule.message);

        if (!firstInvalid) firstInvalid = input;

      }

    });

    if (firstInvalid) {

      firstInvalid.focus();

      return;

    }

    const name =
      document.getElementById("name").value.trim();

    const email =
      document.getElementById("email").value.trim();

    const subject =
      document.getElementById("subject").value.trim();

    const message =
      document.getElementById("message").value.trim();

    if (sendButton) sendButton.disabled = true;
    if (sendLabel) sendLabel.textContent = "Sending…";

    const releaseButton = function () {
      if (sendButton) sendButton.disabled = false;
    };

    if (!window.fetch) {
      flagSendError();
      releaseButton();
      return;
    }

    window.fetch("https://formspree.io/f/mzezajwp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: name,
        email: email,
        subject: subject,
        message: message
      })
    }).then(function (response) {
      if (!response.ok) throw new Error("send failed");
      showSuccessToast();
      confirmSend();
    }).catch(function () {
      flagSendError();
    }).then(function () {
      releaseButton();
    });

  });

}


/*
  Send button — completion feedback, then reset.
*/

const sendButton =
  document.querySelector(".send-button");

const sendLabel =
  document.querySelector(".send-label");

let sendResetTimer = null;
let toastResetTimer = null;


function hideSuccessToast() {

  if (!formSuccess) return;

  window.clearTimeout(toastResetTimer);
  formSuccess.classList.remove("show");
  formSuccess.setAttribute("aria-hidden", "true");

}


function showSuccessToast() {

  if (!formSuccess) return;

  window.clearTimeout(toastResetTimer);
  formSuccess.classList.add("show");
  formSuccess.setAttribute("aria-hidden", "false");

  toastResetTimer = window.setTimeout(function () {
    hideSuccessToast();
  }, 5200);

}


if (toastClose) {
  toastClose.addEventListener("click", hideSuccessToast);
}


function confirmSend() {

  if (!sendButton || !sendLabel) return;

  window.clearTimeout(sendResetTimer);

  sendButton.classList.add("is-sent");
  sendLabel.textContent = "Message sent";

  sendResetTimer = window.setTimeout(function () {

    sendButton.classList.remove("is-sent");
    sendLabel.textContent = "Send message";

  }, 2600);

}


function flagSendError() {

  if (!sendButton || !sendLabel) return;

  window.clearTimeout(sendResetTimer);

  sendLabel.textContent = "Couldn't send. Try again.";

  sendResetTimer = window.setTimeout(function () {

    sendLabel.textContent = "Send message";

  }, 2600);

}


/*
  Section reveals
*/

(function initReveals() {
  const nodes = document.querySelectorAll(".reveal");

  if (!nodes.length) return;

  const reduce = prefersReducedMotion.matches;

  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      root: null,
      rootMargin: "0px 0px -12% 0px",
      threshold: 0.05,
    }
  );

  nodes.forEach(function (el) {
    observer.observe(el);
  });
})();


/*
  Next Smooth Scroll.
  Lenis inertia for wheel/touch scrolling and smooth same-page anchors.
  Progress bar and scroll-to-top UI are intentionally disabled.
*/

(function initNextSmoothScroll() {
  if (typeof window.Lenis !== "function" || prefersReducedMotion.matches) return;

  const lenis = new window.Lenis({
    duration: 1.15,
    easing: function (t) {
      return 1 - Math.pow(1 - t, 3);
    },
    orientation: "vertical",
    gestureOrientation: "vertical",
    smoothWheel: true,
    smoothTouch: false,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    prevent: function (node) {
      return Boolean(
        node &&
        node.matches &&
        node.matches("input, textarea, select, [contenteditable='true'], [data-lenis-prevent]")
      );
    },
  });

  let rafId = 0;

  function raf(time) {
    lenis.raf(time);
    rafId = requestAnimationFrame(raf);
  }

  rafId = requestAnimationFrame(raf);

  window.addEventListener("pagehide", function () {
    cancelAnimationFrame(rafId);
    lenis.destroy();
  }, { once: true });

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = event.target.closest("a[href]");
    if (!anchor || anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("data-lenis-prevent")) return;

    let url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (error) {
      return;
    }

    if (
      url.origin !== window.location.origin ||
      url.pathname !== window.location.pathname ||
      url.search !== window.location.search ||
      !url.hash
    ) return;

    let target;
    try {
      target = document.querySelector(decodeURIComponent(url.hash));
    } catch (error) {
      target = null;
    }

    if (!target) return;

    event.preventDefault();

    const margin = parseInt(window.getComputedStyle(target).scrollMarginTop, 10) || 0;
    lenis.scrollTo(target, { offset: -(margin + 54) });

    window.history.pushState(null, "", url.hash);
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });
})();

