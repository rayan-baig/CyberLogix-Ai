/* The public pages' light motion (3.70.0), with gx.css: the device frames
 * that lean with the scroll and the pointer, the still fridge that floats
 * on /for and /pricing, and the cards that rise in once.
 *
 * Nothing at all for anybody who asked for less movement: html.gx-motion
 * is never added and every rule that moves is scoped under it. Nothing is
 * hidden waiting for this script either: a reveal is a small rise, so a
 * page captured without scrolling still shows everything.
 */
(function () {
  "use strict";
  if (!window.matchMedia || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var root = document.documentElement;
  root.classList.add("gx-motion");

  // The pieces of /pricing that rise in, by what they already are.
  var REVEAL = ".page > .plan-pick > .plan-pick-card, .page > .lede, .page > section, " +
    ".page > details, .page > .panel, .page > h2";

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("gx-in");
      seen.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.1 });

  // The device frames: how far through the screen each one is (-1 below,
  // 0 centred, 1 above) and where the pointer is over it, a few degrees.
  var tilts = [], ticking = false;
  function measure() {
    ticking = false;
    var vh = window.innerHeight || 1;
    tilts.forEach(function (t) {
      if (!t.on) return;
      var r = t.el.getBoundingClientRect();
      var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
      t.el.style.setProperty("--gx-p", Math.max(-1, Math.min(1, p)).toFixed(3));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(measure); } }
  var near = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      tilts.forEach(function (t) { if (t.el === e.target) t.on = e.isIntersecting; });
    });
    onScroll();
  });

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-gx-reveal], " + REVEAL), function (el, i) {
      el.setAttribute("data-gx-reveal", "");
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : i;
      el.style.setProperty("--gx-d", Math.min(Math.max(sib, 0), 5));
      seen.observe(el);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-gx-tilt]"), function (el) {
      tilts.push({ el: el, on: false });
      near.observe(el);
      seen.observe(el);
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var r = el.getBoundingClientRect();
        el.style.setProperty("--gx-ry", (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + "deg");
        el.style.setProperty("--gx-rx", (((e.clientY - r.top) / r.height - 0.5) * -5).toFixed(2) + "deg");
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--gx-ry", "0deg");
        el.style.setProperty("--gx-rx", "0deg");
      });
    });
    if (tilts.length) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      measure();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
