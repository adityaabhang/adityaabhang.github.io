/* Sizes every media box to the natural shape of its current image or video.
   Boxes: .project-img (cards), .project-img-hero .img-container (detail pages, galleries and
   compare sliders), .video-container (videos in articles). Loose article images and videos
   get a max-width from their own ratio. Nothing is cropped or zoomed. */
(function () {
  "use strict";
  var BOXES = ".project-img, .project-img-hero .img-container, .video-container";
  var LONG = 800;

  function ratio(el) {
    if (el.__ar) return el.__ar;
    if (el.tagName === "IMG" && el.naturalWidth && el.naturalHeight) return el.naturalWidth / el.naturalHeight;
    if (el.tagName === "VIDEO" && el.videoWidth && el.videoHeight) return el.videoWidth / el.videoHeight;
    return 0;
  }

  /* Read a video's shape from its metadata, even when preload="none". */
  function probeVideo(v, done) {
    if (ratio(v)) { done(); return; }
    v.addEventListener("loadedmetadata", done, { once: true });
    var src = v.currentSrc || v.getAttribute("src");
    if (!src) { var s = v.querySelector("source"); src = s && s.src; }
    if (!src) return;
    var p = document.createElement("video");
    p.preload = "metadata"; p.muted = true;
    p.addEventListener("loadedmetadata", function () {
      if (p.videoWidth && p.videoHeight) { v.__ar = p.videoWidth / p.videoHeight; done(); }
      p.removeAttribute("src"); p.load();
    }, { once: true });
    p.src = src;
  }

  function whenKnown(el, done) {
    if (ratio(el)) { done(); return; }
    if (el.tagName === "IMG") el.addEventListener("load", done, { once: true });
    else probeVideo(el, done);
  }

  function current(box) {
    var active = box.querySelector("img.active");
    if (active && ratio(active)) return active;
    var els = box.querySelectorAll("img, video");
    for (var i = 0; i < els.length; i++) if (!active && ratio(els[i])) return els[i];
    return null;
  }

  function update(box) {
    var el = current(box);
    if (!el) return;
    box.style.setProperty("--ar", ratio(el).toFixed(5));
  }

  function initBox(box) {
    var media = [].slice.call(box.querySelectorAll("img, video"));
    if (!media.length) return;
    media.forEach(function (el) { whenKnown(el, function () { update(box); }); });
    update(box);
    if (box.querySelector(".proj-gallery") && "MutationObserver" in window) {
      new MutationObserver(function () { update(box); })
        .observe(box, { subtree: true, attributes: true, attributeFilter: ["class"] });
    }
  }

  function initLoose() {
    document.querySelectorAll("article img, article video").forEach(function (el) {
      if (el.closest(BOXES) || el.closest(".compare-slider")) return;
      el.classList.add("fit-img");
      whenKnown(el, function () { el.style.setProperty("--ar", ratio(el).toFixed(5)); });
    });
  }

  function init() {
    document.querySelectorAll(BOXES).forEach(initBox);
    initLoose();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
