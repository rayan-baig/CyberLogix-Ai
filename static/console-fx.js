/* The console's and /today's light motion (3.70.0), with console-fx.css.
 *
 * Calm and cheap: no 3D in the working console, only CSS and SVG.
 *   - each sparkline draws itself once, the first time it is on screen;
 *   - the rings on the summary tiles fill once;
 *   - the dot of every unit that is reporting pulses softly, in step
 *     across the page however often the list is redrawn;
 *   - /today's rows rise in once.
 * The console redraws its lists on every poll, so "once" is kept here by
 * what each thing is (a sparkline by its sensor, a ring by its tile), not
 * by the element, which is new every time.
 *
 * Nothing at all for reduced motion: html.fx is never added, and every
 * rule in console-fx.css that moves is scoped under it.
 */
(function () {
  "use strict";
  if (!window.matchMedia || !("IntersectionObserver" in window) || !window.MutationObserver) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("fx");

  var PULSE_MS = 2600;
  var seen = Object.create(null);
  function first(key) { if (seen[key]) return false; seen[key] = 1; return true; }

  var view = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      view.unobserve(e.target);
      play(e.target);
    });
  }, { threshold: 0.2 });

  function play(el) {
    if (el.tagName === "polyline") {
      requestAnimationFrame(function () { el.style.strokeDashoffset = "0"; });
      var svg = el.ownerSVGElement;
      if (svg) svg.classList.add("fx-drawn");
    } else {
      el.classList.add("fx-go");
    }
  }

  function sparkline(svg) {
    var key = svg.getAttribute("aria-label") || "";
    if (!key || !first("spark:" + key)) return;
    var line = svg.querySelector("polyline");
    if (!line || typeof line.getTotalLength !== "function") return;
    var length = line.getTotalLength();
    if (!(length > 0)) return;
    svg.classList.add("fx-spark");
    line.style.strokeDasharray = length + " " + length;
    line.style.strokeDashoffset = String(length);
    view.observe(line);
  }

  function ring(svg) {
    var key = svg.getAttribute("data-ring") || "";
    if (!key || !first("ring:" + key)) return;
    var fill = svg.querySelector(".tile-ring-fill");
    var part = fill ? parseFloat(fill.getAttribute("stroke-dasharray")) : NaN;
    if (!isFinite(part)) return;
    svg.style.setProperty("--fx-part", String(part));
    svg.classList.add("fx-ring");
    view.observe(svg);
  }

  function row(el, i) {
    if (!first("row:" + (el.textContent || "").slice(0, 60))) return;
    el.classList.add("fx-row");
    el.style.setProperty("--fx-i", Math.min(i, 8));
    view.observe(el);
  }

  // A dot keeps one beat however often its list is redrawn.
  function inStep(dot) {
    dot.style.animationDelay = "-" + Math.round(performance.now() % PULSE_MS) + "ms";
  }

  function sweep(scope) {
    if (!scope.querySelectorAll) return;
    Array.prototype.forEach.call(scope.querySelectorAll("svg.spark"), sparkline);
    Array.prototype.forEach.call(scope.querySelectorAll("svg.tile-ring"), ring);
    Array.prototype.forEach.call(scope.querySelectorAll("#things > .thing"), row);
    Array.prototype.forEach.call(scope.querySelectorAll(
      ".sensor-top .badge:not(.s-muted) .dot, .thing-word:not(.w-quiet)"), inStep);
  }

  var queued = [];
  var flush = function () {
    var list = queued; queued = [];
    list.forEach(sweep);
  };
  function start() {
    sweep(document);
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        Array.prototype.forEach.call(r.addedNodes, function (n) {
          if (n.nodeType === 1) {
            if (!queued.length) requestAnimationFrame(flush);
            var p = n.parentElement || n;
            if (queued.indexOf(p) < 0) queued.push(p);
          }
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
