/* Starts the front page's 3D hero (kryo-hero.js), or leaves the still
 * picture where it is (3.70.0).
 *
 * The picture (static/gx/kryo-poster-*.webp) is in the page from the first
 * paint, in the box the canvas will use, so the page looks finished with
 * or without this. The scene is fetched only:
 *   - after the page has loaded and painted,
 *   - when the hero is near the screen,
 *   - and never for reduced motion, Save-Data, or a device that says it
 *     has under 4 GB of memory. No WebGL: kryo-hero.js gives up and the
 *     picture stays.
 * The module's address is on the stage (data-module), versioned by the
 * server like every other /static/ file.
 */
(function () {
  "use strict";
  var stage = document.getElementById("kryo-stage");
  if (!stage || !stage.dataset.module) return;

  function stillOnly() {
    if (!window.matchMedia || !("IntersectionObserver" in window)) return true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    var c = navigator.connection;
    if (c && c.saveData) return true;
    if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4) return true;
    return false;
  }
  if (stillOnly()) { stage.classList.add("is-still"); return; }

  // The second picture (the alert after "I'm on it"), only for the moment.
  function preload() {
    var ack = stage.querySelector("img[data-src]");
    if (ack) { ack.src = ack.getAttribute("data-src"); ack.removeAttribute("data-src"); }
  }

  var started = false;
  function begin() {
    if (started) return;
    started = true;
    preload();
    import(stage.dataset.module).then(function (m) {
      if (!m.start(stage)) stage.classList.add("is-still");
    }).catch(function () { stage.classList.add("is-still"); });
  }

  function watch() {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      begin();
    }, { rootMargin: "200px 0px" });
    io.observe(stage);
  }

  function afterPaint() { requestAnimationFrame(function () { setTimeout(watch, 0); }); }
  if (document.readyState === "complete") afterPaint();
  else window.addEventListener("load", afterPaint, { once: true });
})();
