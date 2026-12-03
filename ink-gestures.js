(function (root) {
  "use strict";
  function measure(rects, segments) {
    let total = 0, covered = 0;
    rects.forEach(function (r) {
      const ranges = [];
      total += Math.max(0, r.right - r.left);
      segments.forEach(function (s) {
        const y = (s[1] + s[3]) / 2;
        if (y < r.top - 6 || y > r.bottom + 6 || Math.abs(s[2] - s[0]) < .5) return;
        const a = Math.max(r.left, Math.min(s[0], s[2])), b = Math.min(r.right, Math.max(s[0], s[2]));
        if (b > a) ranges.push([a,b]);
      });
      ranges.sort(function (a,b) { return a[0] - b[0]; });
      let end = -Infinity;
      ranges.forEach(function (range) { covered += Math.max(0, range[1] - Math.max(end, range[0])); end = Math.max(end, range[1]); });
    });
    return {fraction:total ? covered / total : 0, covered:covered};
  }
  function createTools() {
    let held = false, ink = null;
    return {
      get held() { return held; },
      get ink() { return held ? ink : null; },
      take: function () { held = !held; return held; },
      dip: function (colour) { if (!held || !["common","diff"].includes(colour)) return false; ink = colour; return true; }
    };
  }
  function attach(surface, options) {
    const ns = "http://www.w3.org/2000/svg";
    let active = null, records = new WeakMap();
    function rects(target) { return Array.from(target.getClientRects()).map(function (r) { return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}; }); }
    function layer(paper) {
      let svg = paper.querySelector(".writing-ink-layer");
      if (!svg) { svg = document.createElementNS(ns,"svg"); svg.classList.add("writing-ink-layer"); svg.setAttribute("aria-hidden","true"); paper.append(svg); }
      return svg;
    }
    function paint(paper, rectangles, segment, colour) {
      const svg = layer(paper), box = paper.getBoundingClientRect();
      rectangles.forEach(function (r) {
        const y = (segment[1] + segment[3]) / 2;
        if (y < r.top - 6 || y > r.bottom + 6) return;
        const a = Math.max(r.left, Math.min(segment[0],segment[2])), b = Math.min(r.right, Math.max(segment[0],segment[2]));
        if (b - a < .5) return;
        const path = document.createElementNS(ns,"path"), baseline = r.bottom - box.top - 2;
        path.setAttribute("d", "M " + (a-box.left) + " " + baseline + " Q " + ((a+b)/2-box.left) + " " + (baseline+.7) + " " + (b-box.left) + " " + (baseline-.3));
        path.setAttribute("fill","none"); path.setAttribute("stroke",colour === "diff" ? "#ac3d28" : "#202820"); path.setAttribute("stroke-width","4"); path.setAttribute("stroke-linecap","round"); path.setAttribute("opacity",".88");
        svg.append(path);
      });
    }
    function start(event) {
      const target = event.target.closest(".ink-target");
      if (!target || target.classList.contains("ink-marked") || !options.accept(target)) return;
      if (!options.tools.held) return options.toast("Take the brush from the desk first.");
      if (!options.tools.ink) return options.toast("Dip the brush in an ink dish before drawing.");
      if (options.tools.ink !== (target.dataset.ink || "common")) return options.toast("Use black ink for shared meanings and cinnabar for differences.");
      const previous = records.get(target) || [];
      active = {target:target,rects:rects(target),segments:previous,point:[event.clientX,event.clientY],ink:options.tools.ink,paper:target.closest(".ink-paper"),pointer:event.pointerId};
      root.NSAudio?.play("ink");
      surface.setPointerCapture(event.pointerId); event.preventDefault();
    }
    function move(event) {
      if (!active || active.pointer !== event.pointerId) return;
      const point = [event.clientX,event.clientY], segment = active.point.concat(point);
      active.segments.push(segment); records.set(active.target,active.segments);
      paint(active.paper,active.rects,segment,active.ink); active.point = point;
    }
    function finish(event) {
      if (!active || active.pointer !== event.pointerId) return;
      const stroke = active; active = null;
      try { surface.releasePointerCapture(event.pointerId); } catch (error) {}
      const result = measure(stroke.rects,stroke.segments);
      if (result.fraction >= .55 && result.covered >= 16) {
        stroke.target.classList.add("ink-marked",stroke.ink === "diff" ? "ink-cinnabar" : "ink-black");
        options.mark(stroke.target);
      }
    }
    const settings = {signal:options.signal};
    surface.addEventListener("pointerdown",start,settings); surface.addEventListener("pointermove",move,settings); surface.addEventListener("pointerup",finish,settings);
    surface.addEventListener("pointercancel",function () { active = null; },settings);
    // Keyboard users still take and ink the brush before applying an underline.
    surface.addEventListener("keydown",function (event) {
      const target = event.target.closest(".ink-target");
      if (!target || !["Enter"," "].includes(event.key) || target.classList.contains("ink-marked") || !options.accept(target)) return;
      event.preventDefault();
      if (!options.tools.ink) return options.toast("Take the brush and dip it in ink first.");
      if (options.tools.ink !== (target.dataset.ink || "common")) return options.toast("Use black ink for shared meanings and cinnabar for differences.");
      rects(target).forEach(function (r) { paint(target.closest(".ink-paper"),[r],[r.left,r.top+2,r.right,r.top+2],options.tools.ink); });
      root.NSAudio?.play("ink");
      target.classList.add("ink-marked",options.tools.ink === "diff" ? "ink-cinnabar" : "ink-black"); options.mark(target);
    },settings);
    const resize = new ResizeObserver(function () {
      if (options.signal.aborted) return;
      records = new WeakMap();
      surface.querySelectorAll(".ink-paper").forEach(function (paper) {
        const svg = paper.querySelector(".writing-ink-layer"); if (svg) svg.replaceChildren();
        paper.querySelectorAll(".ink-marked").forEach(function (target) { rects(target).forEach(function (r) { paint(paper,[r],[r.left,r.top+2,r.right,r.top+2],target.classList.contains("ink-cinnabar") ? "diff" : "common"); }); });
      });
    });
    surface.querySelectorAll(".ink-paper").forEach(function (paper) { resize.observe(paper); });
    options.signal.addEventListener("abort",function () { resize.disconnect(); active = null; },{once:true});
  }
  const api = {measure:measure,createTools:createTools,attach:attach};
  if (typeof module === "object" && module.exports) module.exports = api;
  root.NSInkGestures = api;
})(typeof window !== "undefined" ? window : globalThis);
