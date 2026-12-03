(function (root) {
  "use strict";
  const $ = function (s,base) { return (base || document).querySelector(s); };
  const $$ = function (s,base) { return Array.from((base || document).querySelectorAll(s)); };
  const sources = [
    {title:"Sacred ancestry",source:"Later Divine-Age narrative",body:'The tradition names <span class="ink-target" tabindex="0" data-key="amaterasu" data-kind="people">Amaterasu Ōmikami</span> as a sacred ancestor and calls Ninigi her <span class="ink-target" tabindex="0" data-key="grandson" data-kind="relation">heavenly grandson</span>.'},
    {title:"Heavenly descent",source:"Later account of the descent",body:'<span class="ink-target" tabindex="0" data-key="ninigi" data-kind="people">Ninigi no Mikoto</span> receives the command and performs the <span class="ink-target" tabindex="0" data-key="descent" data-kind="event">descent from heaven</span>.'},
    {title:"Jimmu ancestry",source:"Later Book III lineage",body:'The narrative presents Jimmu as a <span class="ink-target" tabindex="0" data-key="descendant" data-kind="relation">descendant of the heavenly line</span> and places his <span class="ink-target" tabindex="0" data-key="accession" data-kind="event">accession at Kashihara</span>.'}
  ];
  function toolsMarkup(red) {
    return '<div class="desk-writing-tools"><button class="desk-writing-brush" id="lesson-brush" type="button" aria-label="Take or put down the brush" aria-pressed="false"><img src="assets/shosoin-brush-v2.webp" alt="Paper-wrapped brush resting on the desk"><span>Brush</span></button><button class="desk-ink-dish black" data-ink="common" type="button" aria-label="Dip the brush in black ink" aria-pressed="false"><i></i><span>Black ink' + (red ? '<small>Shared meaning</small>' : '') + '</span></button>' + (red ? '<button class="desk-ink-dish red" data-ink="diff" type="button" aria-label="Dip the brush in cinnabar ink" aria-pressed="false"><i></i><span>Cinnabar<small>Variant detail</small></span></button>' : '') + '</div>';
  }
  function mountTools(scene, surface, options) {
    const tools = root.NSInkGestures.createTools(), brush = $("#lesson-brush"), cursor = options.cursor(surface,false);
    cursor.classList.add("disabled");
    function drawState() {
      brush.setAttribute("aria-pressed",String(tools.held)); scene.classList.toggle("has-brush",tools.held);
      cursor.classList.toggle("disabled",!tools.held); cursor.classList.toggle("desk-red-cursor",tools.ink === "diff");
      $$(".desk-ink-dish",scene).forEach(function (dish) { dish.setAttribute("aria-pressed",String(tools.ink === dish.dataset.ink)); });
    }
    brush.addEventListener("click",function () { tools.take(); drawState(); },{signal:options.controller.signal});
    $$(".desk-ink-dish",scene).forEach(function (dish) { dish.addEventListener("click",function () {
      if (!tools.dip(dish.dataset.ink)) return options.toast("Take the brush before dipping it in ink.");
      drawState();
    },{signal:options.controller.signal}); });
    return tools;
  }
  function renderRecord(options) {
    options.frame("Open the sources by pulling a roller. Take the brush, dip it in black ink, and underline two sacred figures, two lineage relations and two ancient events.","",'<div class="early-desk record-desk"><section class="record-sources-desk" id="unroll-zone"></section><aside class="ancient-record"><h3>上古諸事錄</h3><small>RECORD OF ANCIENT MATTERS</small><div id="record-people"><b>SACRED FIGURES</b></div><div id="record-relations"><b>LINEAGE RELATIONS</b></div><div id="record-events"><b>ANCIENT EVENTS</b></div><div id="record-sources"><b>MATERIAL SOURCES</b></div></aside>' + toolsMarkup(false) + '</div>');
    const scene = $(".record-desk"), zone = $("#unroll-zone"), signal = options.controller.signal;
    const tally = document.createElement("ol"); tally.className = "record-tallies"; tally.setAttribute("aria-label","Collection by category");
    tally.innerHTML = '<li data-kind="people">Sacred figures <span>0/2</span></li><li data-kind="relation">Lineage relations <span>0/2</span></li><li data-kind="event">Ancient events <span>0/2</span></li>';
    $(".task-status").append(tally);
    sources.forEach(function (data,index) {
      const section = document.createElement("article"); section.className = "trace-scroll"; section.dataset.source = data.title;
      section.innerHTML = '<div class="record-scroll-body"><button class="record-roller left" type="button" aria-label="Open source ' + (index+1) + ' with the left roller"></button><div class="scroll-paper ink-paper"><p>' + data.body + '</p><small>' + data.source + '</small></div><button class="record-roller right" type="button" aria-label="Open source ' + (index+1) + ' with the right roller"></button></div>';
      $$(".record-roller",section).forEach(function (roller) {
        let dragging = false;
        function open(progress) { progress = Math.max(8,Math.min(100,progress)); section.style.setProperty("--inset",(50-progress/2)+"%"); section.classList.toggle("readable",progress >= 78); }
        function move(event) { if (!dragging) return; const r = section.getBoundingClientRect(), centre = r.left+r.width/2; open((roller.classList.contains("left") ? centre-event.clientX : event.clientX-centre)/(r.width/2)*100); }
        roller.addEventListener("pointerdown",function (event) { dragging = true; roller.setPointerCapture(event.pointerId); move(event); },{signal:signal});
        roller.addEventListener("pointermove",move,{signal:signal});
        roller.addEventListener("pointerup",function (event) { dragging = false; try { roller.releasePointerCapture(event.pointerId); } catch (error) {} },{signal:signal});
        roller.addEventListener("pointercancel",function () { dragging = false; },{signal:signal});
        roller.addEventListener("keydown",function (event) { if (["Enter"," "].includes(event.key)) { event.preventDefault(); open(100); } },{signal:signal});
      });
      zone.append(section);
    });
    const tools = mountTools(scene,zone,options), counts = {people:0,relation:0,event:0}, found = new Set();
    let doneTimer = null;
    root.NSInkGestures.attach(zone,{tools:tools,signal:signal,toast:options.toast,accept:function (target) { return target.closest(".trace-scroll").classList.contains("readable"); },mark:function (target) {
      if (found.has(target.dataset.key)) return;
      found.add(target.dataset.key); counts[target.dataset.kind] += 1;
      const destination = target.dataset.kind === "people" ? "#record-people" : target.dataset.kind === "relation" ? "#record-relations" : "#record-events";
      const chip = document.createElement("span"); chip.textContent = target.textContent; $(destination).append(chip);
      const source = target.closest(".trace-scroll").dataset.source;
      if (!$$("#record-sources span").some(function (node) { return node.textContent === source; })) { const tag = document.createElement("span"); tag.textContent = source; $("#record-sources").append(tag); }
      $("li[data-kind="+target.dataset.kind+"] span",tally).textContent = counts[target.dataset.kind]+"/2";
      options.progress(found.size,6);
      if (found.size === 6) { $$(".trace-scroll").forEach(function (scroll) { scroll.classList.add("closing"); }); doneTimer = setTimeout(function () { if (!signal.aborted) options.complete(); },800); }
    }});
    signal.addEventListener("abort",function () { clearTimeout(doneTimer); },{once:true});
    options.progress(0,6);
  }
  function createComparison() {
    const groups = {person:new Set(),event:new Set(),rule:new Set()}, differences = new Set(), placed = new Set();
    return {
      get score() { return Object.values(groups).filter(function (set) { return set.size === 2; }).length + differences.size + placed.size; },
      mark:function (side,kind,key,ink) {
        if (!["a","b"].includes(side) || kind !== ink) return false;
        if (kind === "common" && groups[key]) { const before = groups[key].size; groups[key].add(side); return groups[key].size !== before; }
        if (kind === "diff" && key === side && !differences.has(key)) { differences.add(key); return true; }
        return false;
      },
      shared:function (key) { return groups[key] && groups[key].size === 2; },
      place:function (key,slot) { if (key !== slot || !differences.has(key) || placed.has(key)) return false; placed.add(key); return true; }
    };
  }
  function renderCompare(options) {
    const textA = '<span class="ink-target" tabindex="0" data-ink="common" data-group="person">The heavenly grandson</span> <span class="ink-target" tabindex="0" data-ink="common" data-group="event">descends to the land</span> <span class="ink-target" tabindex="0" data-ink="diff" data-slip="a">after receiving the command directly from the solar deity</span> <span class="ink-target" tabindex="0" data-ink="common" data-group="rule">and is charged to rule it.</span>';
    const textB = '<span class="ink-target" tabindex="0" data-ink="common" data-group="person">The heavenly grandson</span> <span class="ink-target" tabindex="0" data-ink="diff" data-slip="b">is preceded by another intermediary in the sequence</span>, <span class="ink-target" tabindex="0" data-ink="common" data-group="event">descends to the land</span> <span class="ink-target" tabindex="0" data-ink="common" data-group="rule">and is charged to rule it.</span>';
    options.frame("Take the brush and dip it in black ink to underline shared meanings, or cinnabar to underline differences. Move both resulting paper slips into 一書曰.","",'<div class="early-desk compare-desk"><div class="compare-scroll-field"><section class="account-scroll"><i class="desk-scroll-rod left" aria-hidden="true"></i><div class="variant-sheet ink-paper" id="sheet-a" data-side="a"><h3>ACCOUNT A</h3><p>' + textA + '</p></div><i class="desk-scroll-rod right" aria-hidden="true"></i></section><section class="account-scroll"><i class="desk-scroll-rod left" aria-hidden="true"></i><div class="variant-sheet ink-paper" id="sheet-b" data-side="b"><h3>ACCOUNT B</h3><p>' + textB + '</p></div><i class="desk-scroll-rod right" aria-hidden="true"></i></section></div><aside class="variant-column"><h3>一書曰</h3><small>ONE WRITING SAYS</small><div class="variant-slip-slot" data-accept="a" role="button" tabindex="0" aria-label="Place the variant from Account A"><span>Account A</span></div><div class="variant-slip-slot" data-accept="b" role="button" tabindex="0" aria-label="Place the variant from Account B"><span>Account B</span></div></aside><div class="compare-results"><div id="common-links"><b>SHARED MEANINGS</b></div><div class="variant-slip-bank" id="variant-slip-bank" aria-label="Extracted variant paper slips"></div></div>' + toolsMarkup(true) + '</div>');
    const scene = $(".compare-desk"), field = $(".compare-scroll-field"), signal = options.controller.signal, model = createComparison(), tags = new Set();
    const tools = mountTools(scene,field,options);
    let selected = null;
    function update() { options.progress(model.score,7); if (model.score === 7) options.complete(); }
    function choose(slip) { if (slip.classList.contains("placed")) return; selected = slip; $$(".variant-slip").forEach(function (item) { item.classList.toggle("picked",item === slip); }); }
    function place(slip,slot) {
      if (!slip || !model.place(slip.dataset.key,slot.dataset.accept)) return options.toast("Place each variant in its corresponding account slot.");
      slip.classList.remove("picked"); slip.classList.add("placed"); slip.draggable = false; slot.classList.add("correct"); slot.replaceChildren(slip); root.NSAudio?.play("paper"); selected = null; update();
    }
    root.NSInkGestures.attach(field,{tools:tools,signal:signal,toast:options.toast,accept:function () { return true; },mark:function (target) {
      const side = target.closest(".variant-sheet").dataset.side, kind = target.dataset.ink, key = target.dataset.group || target.dataset.slip;
      if (!model.mark(side,kind,key,tools.ink)) return;
      if (kind === "common" && model.shared(key) && !tags.has(key)) {
        tags.add(key); const tag = document.createElement("span"); tag.textContent = key === "person" ? "Same central figure" : key === "event" ? "Same descent event" : "Same command to rule"; $("#common-links").append(tag);
      }
      if (kind === "diff") {
        const slip = document.createElement("div"); slip.className = "variant-slip"; slip.dataset.key = key; slip.tabIndex = 0; slip.setAttribute("role","button"); slip.draggable = false; slip.innerHTML = '<small>ACCOUNT ' + side.toUpperCase() + '</small><p></p>'; $("p",slip).textContent = target.textContent;
        let drag = null, ghost = null;
        function cleanDrag() { if (ghost) ghost.remove(); ghost = null; drag = null; slip.classList.remove("is-dragging"); }
        slip.addEventListener("pointerdown",function (event) {
          if (slip.classList.contains("placed") || event.button !== 0) return;
          drag = {x:event.clientX,y:event.clientY,moved:false};
          slip.setPointerCapture(event.pointerId);
          event.preventDefault();
        },{signal:signal});
        slip.addEventListener("pointermove",function (event) {
          if (!drag) return;
          if (!drag.moved && Math.hypot(event.clientX-drag.x,event.clientY-drag.y) < 7) return;
          if (!ghost) {
            const box = slip.getBoundingClientRect(); ghost = document.createElement("div"); ghost.className = "variant-drag-ghost"; ghost.innerHTML = slip.innerHTML; ghost.style.width = box.width+"px"; ghost.setAttribute("aria-hidden","true"); document.body.append(ghost); slip.classList.add("is-dragging");
          }
          drag.moved = true; ghost.style.left = event.clientX+"px"; ghost.style.top = event.clientY+"px";
        },{signal:signal});
        slip.addEventListener("pointerup",function (event) {
          if (!drag) return;
          const moved = drag.moved;
          try { slip.releasePointerCapture(event.pointerId); } catch (error) {}
          const destination = document.elementFromPoint(event.clientX,event.clientY)?.closest(".variant-slip-slot");
          cleanDrag();
          if (moved && destination) place(slip,destination);
          else if (!moved) choose(slip);
        },{signal:signal});
        slip.addEventListener("pointercancel",cleanDrag,{signal:signal});
        signal.addEventListener("abort",cleanDrag,{once:true});
        slip.addEventListener("click",function () { choose(slip); },{signal:signal});
        slip.addEventListener("keydown",function (event) { if (["Enter"," "].includes(event.key)) { event.preventDefault(); choose(slip); } },{signal:signal});
        $("#variant-slip-bank").append(slip);
      }
      update();
    }});
    $$(".variant-slip-slot").forEach(function (slot) {
      slot.addEventListener("dragover",function (event) { event.preventDefault(); },{signal:signal});
      slot.addEventListener("drop",function (event) { event.preventDefault(); const key = event.dataTransfer.getData("text/plain"); place($$(".variant-slip",scene).find(function (item) { return item.dataset.key === key; }),slot); },{signal:signal});
      slot.addEventListener("click",function () { if (selected) place(selected,slot); },{signal:signal});
      slot.addEventListener("keydown",function (event) { if (event.target === slot && ["Enter"," "].includes(event.key)) { event.preventDefault(); if (selected) place(selected,slot); } },{signal:signal});
    });
    options.progress(0,7);
  }
  const api = {record:renderRecord,compare:renderCompare,createComparison:createComparison};
  if (typeof module === "object" && module.exports) module.exports = api;
  root.NSEarlyDesks = api;
})(typeof window !== "undefined" ? window : globalThis);
