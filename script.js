"use strict";

// Keep native scrolling, history, and user control. Reveal each section once.
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealElements = document.querySelectorAll(".reveal");
let revealObserver;

function showAllSections() {
  revealObserver?.disconnect();
  revealElements.forEach((element) => element.classList.remove("is-pending"));
}

if (!motionPreference.matches && "IntersectionObserver" in window) {
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("is-pending");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -30px 0px" },
  );
  revealElements.forEach((element) => {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add("is-pending");
    revealObserver.observe(element);
  });
}
motionPreference.addEventListener("change", showAllSections);
window.addEventListener("beforeprint", showAllSections);
document.addEventListener("focusin", (event) => {
  event.target.closest(".reveal")?.classList.remove("is-pending");
});

// Move focus as well as the viewport for accessible in-page navigation.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    target.classList.remove("is-pending");
    target
      .querySelectorAll(".is-pending")
      .forEach((element) => element.classList.remove("is-pending"));
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });
});

const form = document.getElementById("contactForm");
// The ring follows actual document progress in both scroll directions.
const backToTop = document.getElementById("backToTop");
if (backToTop) {
  const ring = backToTop.querySelector(".scroll-ring-progress");
  let framePending = false;
  function updateScrollProgress() {
    framePending = false;
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    ring.style.strokeDashoffset = String(100 * (1 - progress));
    backToTop.hidden = window.scrollY < 160 || distance <= 0;
  }
  function scheduleScrollProgress() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateScrollProgress);
  }
  window.addEventListener("scroll", scheduleScrollProgress, { passive: true });
  window.addEventListener("resize", scheduleScrollProgress);
  window.addEventListener("pageshow", scheduleScrollProgress);
  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleScrollProgress).observe(document.documentElement);
  }
  updateScrollProgress();
}
const status = document.getElementById("formStatus");
const submitButton = form.querySelector('button[type="submit"]');
const submitLabel = submitButton.querySelector(".send-label");
const fields = ["name", "email", "subject", "message"].map((id) =>
  document.getElementById(id),
);
let submitting = false;

// Native validation remains available if JavaScript cannot load.
form.noValidate = true;
fields.forEach((field) => {
  field.addEventListener("input", () => {
    field.removeAttribute("aria-invalid");
    document.getElementById(`${field.id}-error`).textContent = "";
    if (!submitting) status.textContent = "";
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitting) return;
  status.textContent = "";
  status.classList.remove("is-error");
  let firstInvalid;
  fields.forEach((field) => {
    const value = field.value.trim();
    const error = document.getElementById(`${field.id}-error`);
    let message = "";
    if (!value)
      message = `Please enter ${field.id === "email" ? "your email address" : field.id === "name" ? "your name" : `a ${field.id}`}.`;
    else if (!field.validity.valid)
      message =
        field.id === "email"
          ? "Please enter a valid email address."
          : "Please check this field.";
    error.textContent = message;
    if (message) {
      field.setAttribute("aria-invalid", "true");
      firstInvalid ??= field;
    } else field.removeAttribute("aria-invalid");
  });
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  submitting = true;
  submitButton.disabled = true;
  submitLabel.textContent = "Sending…";
  form.setAttribute("aria-busy", "true");
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(
        Object.fromEntries(
          fields.map((field) => [field.name, field.value.trim()]),
        ),
      ),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Submission failed");
    status.textContent = "Message sent. Thanks for getting in touch.";
    form.reset();
  } catch {
    status.classList.add("is-error");
    status.textContent =
      "Couldn’t send your message. Please try again or use the email link.";
  } finally {
    window.clearTimeout(timeout);
    submitting = false;
    submitButton.disabled = false;
    submitLabel.textContent = "Send message";
    form.removeAttribute("aria-busy");
  }
});
