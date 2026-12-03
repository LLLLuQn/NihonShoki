(function () {
  "use strict";

  const roles = {
    oshima: {
      name: "Nakatomi no Ōshima", jp: "中臣大嶋", title: "Recording Scribe", year: "681 · TENMU 10",
      fact: "The Nihon Shoki records that Ōshima personally took up the brush when ancient matters and imperial genealogies were ordered to be recorded.",
      goal: "Record ancient traditions, preserve variant accounts, and organize the lineage narrated in the source material.",
      stages: [
        { no: "01", title: "Record Ancient Traditions", type: "record", output: "Record of Ancient Matters", brief: "In 681, the court ordered imperial genealogies and ancient matters to be recorded; the surviving chronicle says Ōshima personally took up the brush." },
        { no: "02", title: "Collate Variant Traditions", type: "compare", output: "Main account with issho variant notes", brief: "The divine-age books of the Nihon Shoki preserve multiple versions with the formula issho ni iwaku, “one writing says.”" },
        { no: "03", title: "Organize the Imperial Lineage", type: "lineage", output: "Lineage as narrated in the Nihon Shoki", brief: "This task reconstructs the lineage narrated by the text; it does not claim that modern historical research has verified every figure or relationship." }
      ],
      ending: { date: "681 · RECORDING STAGE", title: "Ancient materials recorded", copy: "Ōshima’s work ends with source records and a narrated lineage map for later compilers. It does not end with a court presentation." }
    },
    kiyohito: {
      name: "Ki no Kiyohito", jp: "紀清人", title: "Commissioned Historian", year: "714 · WADŌ 7",
      fact: "The Shoku Nihongi records that Ki no Kiyohito and Miyake no Fujimaro were ordered to compile a national history.",
      goal: "Search different kinds of evidence, identify imperial-annal structure, and organize the Jimmu accession as chronological court history.",
      stages: [
        { no: "04", title: "Search the Archive", type: "archive", output: "National-history source dossier", brief: "Court historians worked from different kinds of material. The specific surviving passages used in this simulation are not attributed personally to Kiyohito." },
        { no: "05", title: "Find the Imperial Annal Pattern", type: "rulers", output: "Succession context + date + accession + place pattern board", brief: "Chinese imperial annals often organize successions through recurring but non-identical information functions. The Nihon Shoki did not simply copy one Chinese passage word for word." },
        { no: "06", title: "Enter Jimmu into the Chronicle", type: "jimmu", output: "Chronological Jimmu accession entry", brief: "The date conventionally converted as 660 BCE belongs to the legendary chronology constructed by the Nihon Shoki, not a modern verified date." }
      ],
      ending: { date: "714 · COMPILATION STAGE", title: "A chronological entry prepared", copy: "Kiyohito’s route ends with a source dossier, an annal template, and a draft accession entry. It does not end with a court presentation." }
    },
    toneri: {
      name: "Prince Toneri", jp: "舍人親王", title: "Chief Compiler and Presenter", year: "720 · YŌRŌ 4",
      fact: "The Shoku Nihongi records that Prince Toneri compiled the Nihon-gi by imperial command and presented thirty textual volumes with one volume of genealogy.",
      goal: "Arrange the complete chronicle, make its constructed imperial continuity visible, and complete the formal court presentation.",
      stages: [
        { no: "07", title: "Arrange the Scroll Groups", type: "scrolls", output: "Thirty-volume structure from the Divine Age to Jitō", brief: "The completed Nihon Shoki consisted of thirty textual volumes, arranged from the divine-age narratives through the reign of Empress Jitō." },
        { no: "07", title: "Into the Chronicle · Phase II", type: "continuity", output: "Five compiled narrative blocks from divine ancestry to the written chronicle", brief: "The ordered scroll draws Prince Toneri into its pages. Gather each era’s narrative fragments in sequence. Mythic origins, legendary founding and later court history become five compiled blocks." },
        { no: "08", title: "Present the Chronicle at Court", type: "present", output: "The chronicle presented and the archive ceremony completed", brief: "Become Prince Toneri in a first-person court ceremony: enter the hall, present the completed history, receive the decree and preserve the books. The Shoku Nihongi records the presentation in 720 of thirty textual volumes and one genealogy; the dialogue and ritual here are dramatized." }
      ],
      ending: { date: "720 · YŌRŌ 4", title: "The chronicle presented", copy: "Thirty textual volumes and one volume of genealogy have been checked and presented. Packing, binding, writing, and sealing are interactive simulations of that presentation." }
    }
  };

  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
  const screens = $$(".screen");
  const SAVE_KEY = "nihon-shoki-game-v5";
  let state = loadState();
  let sessionMode = state.mode || "role";
  let dossierRole = null;
  let currentRole = state.lastRole;
  let currentStage = 0;
  let levelSolved = false;
  let pickedItem = null;
  let toastTimer = null;
  let archiveControls = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved && saved.progress) return saved;
    } catch (error) {}
    return { mode: null, lastRole: null, progress: { oshima: 0, kiyohito: 0, toneri: 0 } };
  }

  function saveState() {
    state.mode = sessionMode;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    updateContinue();
  }

  function showScreen(id) {
    if (id !== "level-screen" && archiveControls) archiveControls.abort();
    if ($("#game-menu").open) $("#game-menu").close();
    screens.forEach(function (screen) { screen.classList.toggle("active", screen.id === id); });
    $("#victory-modal").hidden = true;
    $("#briefing-modal").hidden = true;
  }

  function updateContinue() {
    const button = $("#continue-game");
    button.disabled = !state.lastRole;
    button.textContent = state.lastRole ? "Continue · " + (state.mode === "full" ? "Complete Chronicle" : roles[state.lastRole].name) : "Continue";
  }

  function toast(message, delay) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { element.classList.remove("show"); }, delay || 2200);
  }

  function showBriefing(stage) {
    $("#briefing-date").textContent = roles[currentRole].year + " · HISTORICAL CONTEXT";
    $("#briefing-title").textContent = stage.title;
    $("#briefing-copy").textContent = stage.brief;
    $("#briefing-modal").hidden = false;
  }

  function setProgress(done, total) {
    $("#hud-progress-label").textContent = done + " / " + total;
    $("#hud-progress-bar").style.width = Math.round(done / total * 100) + "%";
  }

  function levelFrame(instruction, objective, content) {
    // Keep the live status nodes across task re-renders, inside the play area.
    const title = $(".hud-title");
    const progress = $(".hud-progress");
    $("#level-body").innerHTML =
      '<div class="level-intro"><div><span class="simulation-badge">HISTORICAL SIMULATION</span><p>' + instruction + '</p></div><span class="objective">' + objective + '</span></div>' +
      '<div class="game-board"><div class="task-status" aria-label="Current task and collection progress"></div>' + content + '</div>';
    $(".task-status").append(title, progress);
  }

  function renderRoles() {
    const grid = $("#role-grid");
    grid.replaceChildren();
    Object.keys(roles).forEach(function (id) {
      const role = roles[id];
      const card = document.createElement("article");
      card.className = "role-card";
      card.innerHTML =
        '<div class="role-image" aria-hidden="true"></div><span class="jp-name">' + role.jp + '</span>' +
        '<div class="role-card-copy"><span>' + role.year + '</span><h3>' + role.name + '</h3><p>' + role.title + '</p></div>' +
        '<button class="role-card-button" aria-label="Inspect ' + role.name + '"></button>';
      $("button", card).addEventListener("click", function () { openDossier(id); });
      grid.append(card);
    });
  }

  function summarizedStages(role) {
    const result=[];
    role.stages.forEach(function(stage){
      const existing=result.find(function(row){return row.no===stage.no;});
      if(existing){existing.title='Compile the Chronicle';existing.output+=' · '+stage.output;}
      else result.push({...stage});
    });
    return result;
  }

  function openDossier(id) {
    dossierRole = id;
    const role = roles[id];
    $("#dossier-date").textContent = role.year;
    $("#dossier-name").textContent = role.name;
    $("#dossier-title").textContent = role.title;
    $("#dossier-fact").textContent = role.fact;
    const list = $("#dossier-stages");
    list.replaceChildren();
    summarizedStages(role).forEach(function (stage) {
      const item = document.createElement("li");
      item.innerHTML = '<span>' + stage.no + '</span>' + stage.title;
      list.append(item);
    });
    $("#role-dossier").hidden = false;
  }

  function startFullMode(reset) {
    sessionMode = "full";
    if (reset) state.progress = { oshima: 0, kiyohito: 0, toneri: 0 };
    startRoute("oshima", false);
  }

  function startRoute(id, reset) {
    currentRole = id;
    state.lastRole = id;
    if (reset) { state.progress[id] = 0; if (id === "toneri") delete state.toneriRealm; }
    saveState();
    renderRoute(id);
    showScreen("route-screen");
  }

  function renderRoute(id) {
    currentRole = id || currentRole;
    const role = roles[currentRole];
    const progress = state.progress[currentRole];
    $("#route-role").textContent = role.name.toUpperCase() + " · " + role.year + (sessionMode === "full" ? " · FULL MODE" : " · ROLE MODE");
    $("#route-title").textContent = role.title;
    $("#route-goal").innerHTML = '<b>' + role.jp + '</b><span>' + role.name + '</span>';
    $("#route-portrait").dataset.role = currentRole;
    $("#change-role").style.visibility = sessionMode === "full" ? "hidden" : "visible";
    const map = $("#route-map");
    map.replaceChildren();
    const heading = document.createElement("div");
    heading.className = "route-task-heading";
    heading.innerHTML = '<p class="eyebrow">' + (currentRole === "toneri" ? "TWO PHASES · ONE CHRONICLE · COURT PRESENTATION" : "YOUR THREE TASKS") + '</p><h2>' + role.title + '</h2>';
    map.append(heading);
    let selectedStage = Math.min(progress, 2);
    const enter = document.createElement("button");
    enter.className = "game-button route-enter";
    enter.textContent = "ENTER TASK";
    enter.addEventListener("click", function () { launchStage(selectedStage); });
    role.stages.forEach(function (stage, index) {
      if (currentRole === "toneri" && index === 1) return;
      const combined = currentRole === "toneri" && index === 0;
      const targetIndex = combined && progress === 1 ? 1 : index;
      const selected = selectedStage === index || (combined && selectedStage === 1);
      const displayTitle = combined ? "Compile the Chronicle" : stage.title;
      const displayOutput = combined ? "Phase I · Arrange scrolls / Phase II · Gather narrative fragments" : stage.output;
      const complete = combined ? progress >= 2 : index < progress;
      const locked = index > progress;
      const node = document.createElement("article");
      node.className = "stage-node" + (complete ? " complete" : "") + (locked ? " locked" : "") + (selected ? " selected" : "");
      node.innerHTML =
        '<span class="stage-seal">' + (complete ? "✓" : stage.no) + '</span>' +
        '<div><h3>' + displayTitle + '</h3><p>' + displayOutput + '</p></div>' +
        (complete ? '<small class="stage-state">COMPLETE</small>' : '') +
        '<button class="stage-select" aria-label="Select task ' + stage.no + ': ' + displayTitle + '" aria-pressed="' + selected + '" ' + (locked ? "disabled" : "") + '></button>';
      $("button", node).addEventListener("click", function () {
        selectedStage = targetIndex;
        $$(".stage-node", map).forEach(function (row) {
          row.classList.toggle("selected", row === node);
          $("button", row).setAttribute("aria-pressed", String(row === node));
        });
      });
      map.append(node);
    });
    map.append(enter);
    if (progress >= 3) {
      const outcome = document.createElement("button");
      outcome.className = "game-button";
      if (sessionMode === "full" && currentRole !== "toneri") {
        outcome.textContent = currentRole === "oshima" ? "Continue to 714" : "Continue to 720";
        outcome.addEventListener("click", advanceFullMode);
      } else {
        outcome.textContent = currentRole === "toneri" ? "View court presentation" : "View route outcome";
        outcome.addEventListener("click", showEnding);
      }
      map.append(outcome);
    }
  }

  function launchStage(index, skipBriefing) {
    if (archiveControls) archiveControls.abort();
    if (!currentRole || index > state.progress[currentRole]) return;
    currentStage = index;
    levelSolved = false;
    pickedItem = null;
    const stage = roles[currentRole].stages[index];
    $("#hud-stage").textContent = "TASK " + stage.no + (currentRole === "toneri" && index < 2 ? " · PHASE " + (index === 0 ? "I" : "II") : "") + " · " + roles[currentRole].name.toUpperCase();
    $("#level-title").textContent = stage.title;
    const renderers = {
      record: renderRecordGame, compare: renderCompareGame, lineage: renderLineageGame,
      archive: renderArchiveGame, rulers: renderRulerGame, jimmu: renderJimmuGame,
      scrolls: renderScrollGame, continuity: renderContinuityGame, present: renderPresentationGame
    };
    renderers[stage.type]();
    showScreen("level-screen");
    if (!skipBriefing) showBriefing(stage);
  }

  function completeLevel() {
    if (levelSolved) return;
    levelSolved = true;
    window.NSAudio?.play("complete");
    const stage = roles[currentRole].stages[currentStage];
    state.progress[currentRole] = Math.max(state.progress[currentRole], currentStage + 1);
    state.lastRole = currentRole;
    saveState();
    if (currentRole === "toneri" && currentStage === 0) {
      delete state.toneriRealm;
      saveState();
      const controller = new AbortController();
      archiveControls = controller;
      const portal = document.createElement("div");
      portal.className = "scroll-realm-portal";
      portal.innerHTML = '<div class="realm-vortex"><div class="realm-whirlpool" aria-hidden="true"><i></i><i></i><i></i></div><div class="realm-spiral-actor"><img src="assets/toneri-walker.svg" alt="Prince Toneri spiralling into the scroll"><span class="realm-speech">What’s happening?</span></div></div><p>The scroll is pulling me in!</p><small>PHASE II · INTO THE CHRONICLE</small>';
      // Keep the cinematic outside the clipped/scrolled play area.
      document.body.append(portal);
      const timer = setTimeout(function () { if (!controller.signal.aborted) launchStage(1, true); }, 3200);
      controller.signal.addEventListener("abort", function () { clearTimeout(timer); portal.remove(); }, { once: true });
      return;
    }
    $("#victory-title").textContent = stage.title;
    $("#victory-output").textContent = "Output secured: " + stage.output + ".";
    if (currentStage < 2) {
      $("#victory-next").textContent = "Next task";
    } else if (sessionMode === "full" && currentRole !== "toneri") {
      $("#victory-next").textContent = currentRole === "oshima" ? "Continue to 714" : "Continue to 720";
    } else {
      $("#victory-next").textContent = "View route outcome";
    }
    $("#victory-modal").hidden = false;
  }

  function advanceFullMode() {
    if (currentRole === "oshima") startRoute("kiyohito", false);
    else if (currentRole === "kiyohito") startRoute("toneri", false);
    else showEnding();
  }

  function showEnding() {
    const role = roles[currentRole];
    $("#ending-date").textContent = role.ending.date;
    $("#ending-title").textContent = role.ending.title;
    $("#ending-copy").textContent = role.ending.copy;
    const outputs = $("#ending-outputs");
    outputs.replaceChildren();
    summarizedStages(role).forEach(function (stage) {
      const item = document.createElement("div");
      item.innerHTML = '<b>' + stage.no + '</b><br>' + stage.output;
      outputs.append(item);
    });
    const chain = $("#ending-chain");
    if (sessionMode === "full" && currentRole === "toneri") {
      chain.hidden = false;
      chain.innerHTML =
        '<span>Chinese official historiography and imperial-annal form</span><i></i>' +
        '<span>Selection and adaptation at the Japanese court</span><i></i>' +
        '<span>Local myths and imperial succession organized as official history</span><i></i>' +
        '<span>Historical continuity and political authority for imperial rule</span>';
    } else {
      chain.hidden = true;
      chain.replaceChildren();
    }
    showScreen("ending-screen");
  }

  function bindPickPlace(root, itemSelector, slotSelector, validate, onPlaced, onWrong) {
    const items = $$(itemSelector, root);
    const slots = $$(slotSelector, root);
    function choose(item) {
      if (item.classList.contains("placed") || item.dataset.locked === "true") return;
      items.forEach(function (candidate) { candidate.classList.remove("picked"); });
      pickedItem = item;
      item.classList.add("picked");
      toast("Item selected. Choose its destination.");
    }
    function place(item, slot) {
      if (!item || item.classList.contains("placed")) return;
      if (!validate(item, slot)) {
        slot.classList.add("wrong");
        setTimeout(function () { slot.classList.remove("wrong"); }, 360);
        toast(onWrong ? onWrong(item, slot) : "That piece does not belong there.");
        return;
      }
      item.classList.remove("picked");
      item.classList.add("placed");
      item.draggable = false;
      slot.classList.add("correct");
      slot.append(item);
      window.NSAudio?.play("paper");
      pickedItem = null;
      onPlaced(item, slot);
    }
    items.forEach(function (item) {
      item.draggable = true;
      if(item.matches('.jimmu-block')){
        item.tabIndex=0;
        item.addEventListener('keydown',function(event){if(event.target===item&&['Enter',' '].includes(event.key)){event.preventDefault();choose(item);window.NSAudio?.play('paper');}});
      }
      item.addEventListener("dragstart", function (event) { event.dataTransfer.setData("text/plain", item.dataset.key); });
      item.addEventListener("click", function (event) {
        if (event.target.closest("button")) return;
        choose(item);
      });
    });
    slots.forEach(function (slot) {
      if(!slot.hasAttribute('tabindex')){
        slot.tabIndex=0;slot.setAttribute('role','button');
        slot.addEventListener('keydown',function(event){if(event.target===slot&&['Enter',' '].includes(event.key)){event.preventDefault();if(pickedItem)place(pickedItem,slot);}});
      }
      slot.addEventListener("dragover", function (event) { event.preventDefault(); });
      slot.addEventListener("drop", function (event) {
        event.preventDefault();
        const key = event.dataTransfer.getData("text/plain");
        place(items.find(function (item) { return item.dataset.key === key; }), slot);
      });
      slot.addEventListener("click", function () { if (pickedItem) place(pickedItem, slot); });
    });
    return { choose: choose, place: place };
  }

  function addBrushCursor(root, red) {
    const cursor = document.createElement("img");
    cursor.src = "assets/shosoin-brush-v2.webp";
    cursor.alt = "";
    cursor.className = "brush-cursor" + (red ? " cinnabar" : "");
    root.append(cursor);
    root.addEventListener("pointermove", function (event) {
      const box = root.getBoundingClientRect();
      cursor.style.left = event.clientX - box.left + "px";
      cursor.style.top = event.clientY - box.top + "px";
    });
    root.addEventListener("pointerenter", function () { cursor.classList.add("visible"); });
    root.addEventListener("pointerleave", function () { cursor.classList.remove("visible"); });
    return cursor;
  }

  function renderEarlyDesk(kind) {
    const controller = new AbortController();
    archiveControls = controller;
    window.NSEarlyDesks[kind]({frame:levelFrame,progress:setProgress,complete:completeLevel,toast:toast,cursor:addBrushCursor,controller:controller});
  }

  function renderRecordGame() { renderEarlyDesk("record"); }
  function renderCompareGame() { renderEarlyDesk("compare"); }

  function renderLineageGame() {
    levelFrame(
      "Place the six figure seals on the central scroll using the relationships on the right. A golden thread will unite the generations. Inspect the variant account to complete the chart.",
      "6 FIGURES · 1 GOLDEN LINEAGE · 1 VARIANT",
      '<div class="lineage-desk">' +
        '<section class="unfinished-lineage-scroll" aria-label="Arrange and connect the six generations on this scroll"><i class="lineage-scroll-roller left" aria-hidden="true"></i><div class="lineage-draft"><h3>IMPERIAL LINEAGE SCROLL</h3><p id="lineage-hint" aria-live="polite">Place a figure seal in each generation.</p><div id="lineage-draft-track"></div></div><i class="lineage-scroll-roller right" aria-hidden="true"></i></section>' +
        '<aside class="lineage-hint-scroll" aria-label="Relationship scroll"><i class="hint-scroll-rod top" aria-hidden="true"></i><div class="relation-evidence"><h3>RELATIONSHIPS</h3><div class="hint-slips"><p><b>1</b>Amaterasu begins the ancestral line.</p><p><b>2</b>Oshihomimi comes between Amaterasu and Ninigi.</p><p><b>3</b>Ninigi precedes Hohodemi.</p><p><b>4</b>Hohodemi is Ugayafukiaezu’s father.</p><p><b>5</b>Ugayafukiaezu is Jimmu’s father.</p><p><b>6</b>Jimmu closes the six generations.</p></div><div id="variant-note" hidden><b>VARIANT ACCOUNT</b><p>Divine-age accounts differ in naming and sequence. This chart follows the route adopted for this simulation.</p></div></div><i class="hint-scroll-rod bottom" aria-hidden="true"></i></aside>' +
        '<aside class="seal-bank"><div class="seal-bank-caption"><h3>FIGURE SEALS</h3><small>Recovered in Tasks 01–02</small></div><div id="seal-bank" aria-label="Figure seals available for placement"></div></aside>' +
      '</div>'
    );
    const people = [
      ["amaterasu", "Amaterasu Ōmikami", "天照大神"],
      ["oshihomimi", "Ame no Oshihomimi no Mikoto", "天忍穗耳尊"],
      ["ninigi", "Ninigi no Mikoto", "瓊瓊杵尊"],
      ["hohodemi", "Hikohohodemi no Mikoto", "火折尊"],
      ["ugaya", "Ugayafukiaezu no Mikoto", "鸕鷀草葺不合尊"],
      ["jimmu", "Emperor Jimmu", "神武天皇"]
    ];
    const order = ["amaterasu", "oshihomimi", "ninigi", "hohodemi", "ugaya", "jimmu"];
    const bank = $("#seal-bank");
    people.slice().reverse().forEach(function (person) {
      const seal = document.createElement("div");
      seal.className = "person-seal";
      seal.dataset.key = person[0];
      seal.innerHTML = '<i>' + person[2] + '</i><b>' + person[1] + '</b>';
      seal.setAttribute("role", "button");
      seal.tabIndex = 0;
      seal.addEventListener("keydown", function (event) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); seal.click(); } });
      bank.append(seal);
    });
    const stack = $("#lineage-draft-track");
    order.forEach(function (key, index) {
      const slot = document.createElement("div");
      slot.className = "generation-slot drop-slot";
      slot.dataset.accept = key;
      slot.innerHTML = '<span>GENERATION ' + (index + 1) + '</span>';
      slot.tabIndex = 0;
      slot.setAttribute("role", "button");
      slot.setAttribute("aria-label", "Place the selected figure in generation " + (index + 1));
      slot.addEventListener("keydown", function (event) { if (event.target === slot && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); slot.click(); } });
      stack.append(slot);
    });
    const controller = new AbortController();
    archiveControls = controller;
    let placed = 0, branchViewed = false, goldStarted = false, goldComplete = false, finishTimer = null;
    const audio = document.createElement("audio");
    audio.id = "lineage-strings"; audio.src = "assets/lineage-strings-v1.wav"; audio.preload = "auto"; audio.volume = .55;
    audio.setAttribute("aria-hidden", "true"); $(".lineage-desk").append(audio);
    audio.addEventListener("play", function () { audio.dataset.state = "playing"; });
    audio.addEventListener("ended", function () { audio.dataset.state = "ended"; });
    let resize = null;
    controller.signal.addEventListener("abort", function () { clearTimeout(finishTimer); audio.pause(); if (resize) resize.disconnect(); }, { once: true });
    bindPickPlace($(".game-board"), ".person-seal", ".generation-slot", function (item, slot) {
      return item.dataset.key === slot.dataset.accept;
    }, function (item, slot) {
      placed += 1;
      item.classList.add("lineage-ready");
      slot.classList.add("filled");
      if (item.dataset.key === "hohodemi") {
        const branch = document.createElement("button");
        branch.className = "variant-branch";
        branch.textContent = "Variant account";
        branch.addEventListener("click", function (event) {
          event.stopPropagation(); branchViewed = true;
          $("#variant-note").hidden = false;
          update();
        });
        slot.append(branch);
      }
      $("#lineage-hint").textContent = placed < 6 ? "Continue placing the figure seals by generation." : "The six generations join into one golden lineage.";
      update();
      if (placed === 6) beginGoldenLine();
    }, function () { return "That placement conflicts with the generational evidence."; });
    function beginGoldenLine() {
      if (goldStarted || controller.signal.aborted) return;
      goldStarted = true;
      const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
      svg.classList.add("lineage-gold-thread"); svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(ns, "path"); path.setAttribute("pathLength", "1");
      svg.append(path); stack.prepend(svg);
      function layout() {
        const bounds = stack.getBoundingClientRect();
        const slots = $$(".generation-slot", stack);
        svg.setAttribute("viewBox", "0 0 " + stack.scrollWidth + " " + stack.clientHeight);
        const points = slots.map(function (slot) { const r = slot.getBoundingClientRect(); return [r.left-bounds.left+r.width/2, 38]; });
        path.setAttribute("d", points.map(function (p,i) { return (i ? "L " : "M ") + p[0] + " " + p[1]; }).join(" "));
        $$("circle", svg).forEach(function (node) { node.remove(); });
        points.forEach(function (p,i) { const bead = document.createElementNS(ns,"circle"); bead.setAttribute("cx",p[0]); bead.setAttribute("cy",p[1]); bead.setAttribute("r","4"); bead.style.setProperty("--gold-delay",i*.27+"s"); svg.append(bead); });
      }
      layout();
      resize = new ResizeObserver(layout); resize.observe(stack);
      requestAnimationFrame(function () { if (!controller.signal.aborted) svg.classList.add("joining"); });
      $$(".generation-slot", stack).forEach(function (slot,i) { slot.style.setProperty("--gold-delay",i*.27+"s"); slot.classList.add("gold-lit"); });
      audio.muted=window.NSAudio ? !window.NSAudio.enabled : false;
      audio.play().catch(function () { audio.dataset.state = "unavailable"; });
      finishTimer = setTimeout(function () {
        if (controller.signal.aborted) return;
        goldComplete = true; svg.classList.add("joined");
        $("#lineage-hint").textContent = branchViewed ? "The imperial lineage is assembled." : "The golden lineage is complete. Inspect the variant account.";
        update();
      }, 2700);
    }
    function update() {
      setProgress(placed + (goldComplete ? 1 : 0) + (branchViewed ? 1 : 0), 8);
      if (placed === 6 && goldComplete && branchViewed) {
        $(".unfinished-lineage-scroll").classList.add("complete"); completeLevel();
      }
    }
    setProgress(0, 8);
  }

  function renderArchiveGame() {
    levelFrame(
      "Use the arrow keys or the faint edge markers to move. Explore either shelf, carry up to three rolls, then drag suitable sources onto the writing desk.",
      "4 SOURCES · 3 CARRY SLOTS",
      '<div class="archive-game-v3" id="archive-game-v3" data-zone="foyer">' +
        '<div class="archive-darkness"></div><div class="lantern-glow" id="lantern-glow"></div>' +
        '<div class="archive-hotspots" id="archive-hotspots"></div>' +
        '<div class="archive-tooltip" id="archive-tooltip" hidden><small></small><b></b><p></p></div>' +
        '<div class="archive-nav" id="archive-nav"></div>' +
        '<aside class="scroll-inventory" aria-label="Three-slot scroll inventory"><b>INVENTORY</b><div class="inventory-slot" data-slot="0"></div><div class="inventory-slot" data-slot="1"></div><div class="inventory-slot" data-slot="2"></div></aside>' +
        '<section class="archive-desk-drop" id="archive-desk-drop" hidden><div class="desk-rolls" id="desk-rolls"></div><span>Drag a carried scroll onto the wooden desk</span></section>' +
      '</div>'
    );
    const rooms = {
      foyer: { name: "Archive crossing", copy: "Left and right lead to shelves. Forward leads to the desk.", paths: { left: "west", right: "east", up: "desk" } },
      west: { name: "West shelf · close view", copy: "Move the lantern across the rolls. A faint rim marks a roll whose slip can be read.", paths: { down: "foyer" } },
      east: { name: "East shelf · close view", copy: "The rolls are within reach now. Hover over a lit roller before taking it.", paths: { down: "foyer" } },
      desk: { name: "Ki no Kiyohito's writing desk", copy: "Drag a carried roll by its roller into the desk workspace.", paths: { down: "foyer" } }
    };
    const sources = [
      { key: "tradition", zone: "west", label: "Royal descent and ancient traditions", type: "Japanese court tradition", copy: "A lineage narrative with accounts of divine ancestry and early rulers.", value: "Person, descent, and ancestral frame", good: true, x: 52, y: 35, tone: "tan", r: -5, s: 1.05 },
      { key: "poetry", zone: "west", label: "Court poetry collection", type: "Literary anthology", copy: "Poems arranged for performance and seasonal exchange.", value: "Literary expression rather than chronological evidence", good: false, x: 82, y: 64, tone: "indigo", r: 4, s: .85 },
      { key: "court", zone: "west", label: "Dated court memoranda", type: "Court record", copy: "Notices arranged by year, month, day, action, and palace setting.", value: "Chronological evidence", good: true, x: 18, y: 78, tone: "tan", r: -2, s: .88 },
      { key: "list", zone: "west", label: "Lamp oil and cloth tally", type: "Administrative supply list", copy: "Quantities issued to storehouses and offices.", value: "Routine accounting only", good: false, x: 78, y: 83, tone: "tan", r: 5, s: .82 },
      { key: "official", zone: "east", label: "Imperial annals", type: "Chinese official history", copy: "Rulers' accessions and reign events arranged in annal form.", value: "A comparative historiographical structure", good: true, x: 31, y: 31, tone: "indigo", r: 3, s: .86 },
      { key: "foreign", zone: "east", label: "Records of foreign courts and embassies", type: "Chinese external-relations record", copy: "Descriptions of missions, rulers, and diplomatic encounters beyond the Chinese court.", value: "An external comparative account", good: true, x: 23, y: 63, tone: "tan", r: -3, s: .82 },
      { key: "ritual", zone: "east", label: "Buddhist offering manual", type: "Ritual text", copy: "Instructions for offerings, recitation, and ceremonial sequence.", value: "Ritual procedure, not the present historical entry", good: false, x: 69, y: 63, tone: "tan", r: 2, s: .96 },
      { key: "medicine", zone: "east", label: "Medical formulae", type: "Medical text", copy: "Treatments, ingredients, and measures for compounded remedies.", value: "Medical knowledge, not national-history evidence", good: false, x: 78, y: 83, tone: "indigo", r: -4, s: .82 }
    ];
    const game = $("#archive-game-v3");
    const glow = $("#lantern-glow");
    const inventory = [];
    const placed = new Set();
    let zone = "foyer";
    archiveControls = new AbortController();
    const controller = archiveControls, pending = new Set(), roomTimers = new Set();
    function later(fn,ms) { const timer=setTimeout(function () { roomTimers.delete(timer); if (!controller.signal.aborted) fn(); },ms); roomTimers.add(timer); }
    controller.signal.addEventListener("abort",function () { roomTimers.forEach(clearTimeout); roomTimers.clear(); pending.clear(); },{once:true});
    const shelfTargets = window.NSArchiveShelfTargets.create(game,$("#archive-hotspots"),sources,{
      signal:controller.signal,
      removed:function (source) { return placed.has(source.key) || inventory.some(function (item) { return item.key === source.key; }); },
      enter:showTooltip, leave:function () { $("#archive-tooltip").hidden=true; }, collect:collect
    });
    function moveArchive(dir) {
      const next = rooms[zone].paths[dir];
      if (!next) return;
      zone = next;
      renderRoom();
    }
    document.addEventListener("keydown", function (event) {
      const dirs = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
      const dir = dirs[event.key];
      if (!dir || !game.isConnected || !$("#level-screen").classList.contains("active")) return;
      if (document.querySelector("dialog[open]") || !$("#briefing-modal").hidden || !$("#victory-modal").hidden) return;
      if (event.target.closest("input,textarea,select,[contenteditable='true']")) return;
      event.preventDefault();
      moveArchive(dir);
    }, { signal: archiveControls.signal });
    game.addEventListener("pointermove", function (event) {
      const rect = game.getBoundingClientRect();
      glow.style.left = event.clientX - rect.left + "px";
      glow.style.top = event.clientY - rect.top + "px";
    });
    game.addEventListener("dragover", function (event) { event.preventDefault(); });
    game.addEventListener("drop", function (event) {
      event.preventDefault();
      const key = event.dataTransfer.getData("text/scroll-key");
      if (!key) return;
      if (zone === "desk") placeOnDesk(key);
      else if (zone === "west" || zone === "east") returnToShelf(key);
      else toast("Walk close to a shelf or the desk before releasing the roll.");
    });
    function renderRoom() {
      game.dataset.zone = zone;
      const nav = $("#archive-nav");
      nav.replaceChildren();
      ["left", "right", "up", "down"].forEach(function (dir) {
        const button = document.createElement("button");
        button.dataset.dir = dir;
        button.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M9 16 L26 5 Q29 3 29 7 L29 29 Q29 33 26 31 L9 20 Q6 18 9 16 Z"/></svg>';
        button.disabled = !rooms[zone].paths[dir];
        button.setAttribute("aria-label", dir === "down" ? "Return to archive crossing" : dir === "up" ? "Walk forward to the desk" : "Walk to the " + dir + " shelf");
        button.addEventListener("click", function () { moveArchive(dir); });
        nav.append(button);
      });
      shelfTargets.render(zone);
      $("#archive-desk-drop").hidden = zone !== "desk";
      $("#archive-tooltip").hidden = true;
      renderInventory();
    }
    function showTooltip(source, target) {
      const tooltip = $("#archive-tooltip");
      const gameRect = game.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      $("small", tooltip).textContent = source.type.toUpperCase();
      $("b", tooltip).textContent = source.label;
      $("p", tooltip).textContent = source.copy;
      tooltip.style.left = Math.min(gameRect.width - 285, Math.max(12, targetRect.left - gameRect.left - 90)) + "px";
      tooltip.style.top = Math.max(75, targetRect.top - gameRect.top - 125) + "px";
      tooltip.hidden = false;
    }
    function collect(source, button) {
      if (pending.has(source.key) || placed.has(source.key) || inventory.some(function (item) { return item.key === source.key; })) return;
      if (inventory.length + pending.size >= 3) return toast("The carrying rack is full. Take a roll to the desk or return one to a shelf.");
      pending.add(source.key);
      button.disabled=true;
      button.classList.add("pulling");
      later(function () {
        pending.delete(source.key);
        inventory.push(source);
        renderRoom();
      }, 420);
    }
    function renderInventory() {
      $$(".inventory-slot").forEach(function (slot, index) {
        slot.replaceChildren();
        const source = inventory[index];
        if (!source) return;
        const item = document.createElement("div");
        item.className = "carried-scroll-object " + source.tone;
        item.draggable = true;
        item.dataset.key = source.key;
        item.setAttribute("aria-label", source.label);
        item.innerHTML = '<img src="assets/archive-scroll-prop-v5.webp" alt="">';
        item.addEventListener("pointerenter", function () { showTooltip(source, item); });
        item.addEventListener("pointerleave", function () { $("#archive-tooltip").hidden = true; });
        item.addEventListener("click", function () { showTooltip(source, item); });
        item.addEventListener("dragstart", function (event) {
          event.dataTransfer.setData("text/scroll-key", source.key);
          event.dataTransfer.effectAllowed = "move";
        });
        slot.append(item);
      });
    }
    function returnToShelf(key) {
      const index = inventory.findIndex(function (source) { return source.key === key; });
      if (index < 0) return;
      const source = inventory[index];
      if (source.zone !== zone) return toast("This roll belongs to the other shelf bay.");
      inventory.splice(index, 1);
      toast("The roll slides back into its shelf position.");
      renderRoom();
    }
    function placeOnDesk(key) {
      const index = inventory.findIndex(function (source) { return source.key === key; });
      if (index < 0) return;
      const source = inventory[index];
      const desk = $("#archive-desk-drop");
      desk.classList.add("testing");
      later(function () { desk.classList.remove("testing"); }, 420);
      if (!source.good) {
        desk.classList.add("reject");
        later(function () { desk.classList.remove("reject"); }, 650);
        return toast("This source does not seem able to support the entry… better return it to the shelf.", 3000);
      }
      inventory.splice(index, 1);
      placed.add(source.key);
      const physicalRoll = document.createElement("img");
      physicalRoll.className = "desk-placed-roll " + source.tone;
      physicalRoll.src = "assets/archive-scroll-prop-v5.webp";
      physicalRoll.alt = "";
      physicalRoll.style.setProperty("--desk-index", placed.size - 1);
      $("#desk-rolls").append(physicalRoll);
      setProgress(placed.size, 4);
      renderInventory();
      if (placed.size === 4) {
        $(".archive-desk-drop>span").textContent = "NATIONAL-HISTORY SOURCES ASSEMBLED";
        later(completeLevel, 700);
      }
    }
    renderRoom();
    setProgress(0, 4);
  }

  function renderRulerGame() {
    levelFrame(
      "Take the black brush and mark only compact information phrases: named rulers or successors, dates, accession acts, and settings. Connectives and whole clauses will not hold ink.",
      "6 AUTHENTIC RECORDS · SELECTED PHRASES",
      '<div class="annal-study-v3" id="annal-study-v3">' +
        '<button class="desk-brush" id="desk-brush" aria-label="Take the ink brush"><img src="assets/shosoin-brush-v2.webp" alt="Tang-period paper-wrapped brush"><span>TAKE BRUSH</span></button>' +
        '<aside class="patterns-board-v3" id="patterns-board-v3"><h3>POSSIBLE PATTERNS</h3><div data-kind="context"></div><div data-kind="time"></div><div data-kind="action"></div><div data-kind="place"></div><small>Names, kinship, dates, accession verbs, and court settings recur; function words and entire clauses are not marked.</small></aside>' +
        '<div class="annal-roll-rack" id="annal-roll-rack"></div>' +
        '<section class="annal-open-scroll" id="annal-open-scroll"><div class="scroll-empty"><b>Choose a rolled annal from the right</b><small>Then drag the brush across the Chinese text.</small></div></section>' +
        '<p class="manuscript-note">Chinese punctuation is omitted to echo premodern manuscript practice. Editorial translations use conventional sinological terms; 天子 is rendered “Son of Heaven.”</p>' +
      '</div>'
    );
    const excerpts = [
      {
        work: "史記", title: "《史記·高祖本紀》", subtitle: "Records of the Grand Historian · Basic Annals of Gaozu",
        chinese: [["高祖沛豐邑中陽里人", "none"], ["姓劉氏字季", "context"], ["父曰太公母曰劉媼", "none"], ["甲午", "time"], ["乃", "none"], ["即皇帝位", "action"], ["汜水之陽", "place"]],
        english: "Gaozu was from Zhongyang Ward in Fengyi, Pei. His family name was Liu and his courtesy name was Ji; his father was called Taigong and his mother Liu Ao. On the jiawu day, he assumed the imperial throne on the north bank of the Si River."
      },
      {
        work: "漢書", title: "《漢書·文帝紀》", subtitle: "Book of Han · Annals of Emperor Wen",
        chinese: [["孝文皇帝", "context"], ["高祖中子也", "none"], ["母曰", "none"], ["薄姬", "context"], ["群臣從至上議曰", "none"], ["大王高皇帝子宜為嗣", "none"], ["代王遂", "none"], ["即天子位", "action"], ["皇帝即日夕入", "none"], ["未央宮", "place"]],
        english: "Emperor Xiaowen was Gaozu’s middle son, and his mother was Lady Bo. The ministers argued that the King of Dai, as Gaozu’s son, should inherit. The King of Dai then took the position of Son of Heaven and entered Weiyang Palace that evening."
      },
      {
        work: "漢書", title: "《漢書·惠帝紀》", subtitle: "Book of Han · Annals of Emperor Hui",
        chinese: [["孝惠皇帝", "context"], ["高祖太子也", "none"], ["母曰", "none"], ["呂皇后", "context"], ["十二年四月", "time"], ["高祖崩", "context"], ["五月丙寅", "time"], ["太子", "context"], ["即皇帝位", "action"], ["尊皇后曰皇太后", "none"]],
        english: "Emperor Xiaohui was Gaozu’s crown prince, and his mother was Empress Lü. In the fourth month of the twelfth year, Gaozu died. In the fifth month, on bingyin, the crown prince assumed the imperial throne and honored the empress as empress dowager."
      },
      {
        work: "漢書", title: "《漢書·景帝紀》", subtitle: "Book of Han · Annals of Emperor Jing",
        chinese: [["孝景皇帝", "context"], ["文帝太子也", "none"], ["母曰", "none"], ["竇皇后", "context"], ["後七年六月", "time"], ["文帝崩", "context"], ["丁未", "time"], ["太子", "context"], ["即皇帝位", "action"]],
        english: "Emperor Xiaojing was Emperor Wen’s crown prince, and his mother was Empress Dou. In the sixth month of Emperor Wen’s seventh Later Year, Emperor Wen died. On dingwei, the crown prince assumed the imperial throne."
      },
      {
        work: "後漢書", title: "《後漢書·光武帝紀上》", subtitle: "Book of Later Han · Annals of Emperor Guangwu I",
        chinese: [["世祖光武皇帝", "context"], ["諱秀字文叔", "context"], ["南陽蔡陽人", "none"], ["高祖九世之孫也", "none"], ["鄗南千秋亭五成陌", "place"], ["六月己未", "time"], ["即皇帝位", "action"]],
        english: "Emperor Guangwu, temple name Shizu, had the personal name Xiu and courtesy name Wenshu. He was from Caiyang in Nanyang and was a ninth-generation descendant of Gaozu. At Wuchengmo by Qianqiu Pavilion south of Hao, on jiwei in the sixth month, he assumed the imperial throne."
      },
      {
        work: "後漢書", title: "《後漢書·孝安帝紀》", subtitle: "Book of Later Han · Annals of Emperor An",
        chinese: [["孝安皇帝", "context"], ["諱祜", "context"], ["清河孝王慶之子也", "none"], ["八月", "time"], ["殤帝崩", "context"], ["皇太后御", "none"], ["崇德殿", "place"], ["太尉奉上璽綬", "none"], ["祜", "context"], ["即皇帝位", "action"]],
        english: "Emperor Xiao’an, personal name Hu, was a son of Qing, Prince Xiao of Qinghe. In the eighth month, Emperor Shang died. The empress dowager presided in Chongde Hall; the Grand Commandant presented the imperial seal and sash, and Hu assumed the imperial throne."
      }
    ];
    const targetTotal = excerpts.reduce(function (sum, excerpt) { return sum + excerpt.chinese.filter(function (token) { return token[1] !== "none"; }).length; }, 0);
    const marked = new Set();
    const hinted = new Set();
    const failedStrokes = excerpts.map(function () { return 0; });
    let brushReady = false;
    let open = -1;
    const rack = $("#annal-roll-rack");
    excerpts.forEach(function (excerpt, index) {
      const button = document.createElement("button");
      button.className = "rolled-annal";
      button.innerHTML = '<span>' + excerpt.work + '</span><small>' + (index % 2 ? "II" : "I") + '</small>';
      button.addEventListener("click", function () { open = index; renderExcerpt(); });
      rack.append(button);
    });
    $("#desk-brush").addEventListener("click", function () {
      brushReady = !brushReady;
      $("#desk-brush").classList.toggle("active", brushReady);
      $("#desk-brush span").textContent = brushReady ? "BRUSH IN HAND" : "TAKE BRUSH";
      $("#annal-open-scroll").classList.toggle("brush-ready", brushReady);
      if (brushReady) toast("Hold and sweep the brush across a whole phrase. A partial mark will not hold.");
    });
    function renderExcerpt() {
      const excerpt = excerpts[open];
      $$(".rolled-annal").forEach(function (button, index) { button.classList.toggle("active", index === open); });
      const panel = $("#annal-open-scroll");
      panel.innerHTML = '<div class="annal-title"><h3>' + excerpt.title + '</h3><small>' + excerpt.subtitle + '</small></div><div class="annal-record" id="annal-record"></div><p class="annal-translation">' + excerpt.english + '</p><canvas class="ink-canvas" id="ink-canvas"></canvas><div class="roller left"></div><div class="roller right"></div>';
      const line = $("#annal-record");
      excerpt.chinese.forEach(function (token, tokenIndex) {
        const span = document.createElement("span");
        const key = open + "-" + tokenIndex;
        span.textContent = token[0];
        span.dataset.kind = token[1];
        span.dataset.key = key;
        if (token[1] !== "none") span.classList.add("mark-target");
        if (marked.has(key)) span.classList.add("marked");
        if (hinted.has(key) && !marked.has(key)) span.classList.add("hint-glow");
        line.append(span);
      });
      requestAnimationFrame(bindInkCanvas);
    }
    function bindInkCanvas() {
      const canvas = $("#ink-canvas");
      const panel = $("#annal-open-scroll");
      const rect = panel.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      const ctx = canvas.getContext("2d");
      ctx.scale(ratio, ratio);
      ctx.strokeStyle = "#100e0d";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      let drawing = false;
      let points = [];
      function point(event) {
        const box = canvas.getBoundingClientRect();
        return { x: event.clientX - box.left, y: event.clientY - box.top };
      }
      canvas.addEventListener("pointerdown", function (event) {
        if (!brushReady) return toast("Take the brush from the left side of the desk first.");
        drawing = true;
        window.NSAudio?.play("ink");
        points = [point(event)];
        canvas.setPointerCapture(event.pointerId);
        ctx.globalAlpha = .88;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
      });
      canvas.addEventListener("pointermove", function (event) {
        if (!drawing) return;
        const next = point(event);
        points.push(next);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();
      });
      canvas.addEventListener("pointerup", finishStroke);
      canvas.addEventListener("pointercancel", finishStroke);
      function finishStroke(event) {
        if (!drawing) return;
        drawing = false;
        try { canvas.releasePointerCapture(event.pointerId); } catch (error) {}
        const canvasRect = canvas.getBoundingClientRect();
        let accepted = false;
        $$(".mark-target", panel).forEach(function (target) {
          if (marked.has(target.dataset.key)) return;
          const targetRect = target.getBoundingClientRect();
          const bins = new Set();
          points.forEach(function (sample) {
            const x = sample.x + canvasRect.left;
            const y = sample.y + canvasRect.top;
            if (x >= targetRect.left - 7 && x <= targetRect.right + 7 && y >= targetRect.top - 15 && y <= targetRect.bottom + 15) {
              const fraction = Math.max(0, Math.min(.999, (x - targetRect.left) / Math.max(1, targetRect.width)));
              bins.add(Math.floor(fraction * 10));
            }
          });
          if (bins.size >= 7) {
            marked.add(target.dataset.key);
            hinted.delete(target.dataset.key);
            target.classList.remove("hint-glow");
            target.classList.add("marked");
            accepted = true;
          }
        });
        if (accepted) {
          failedStrokes[open] = 0;
          ctx.clearRect(0, 0, rect.width, rect.height);
          updatePatternBoard();
        } else {
          failedStrokes[open] += 1;
          canvas.classList.add("fading");
          setTimeout(function () { ctx.clearRect(0, 0, rect.width, rect.height); canvas.classList.remove("fading"); }, 1700);
          if (failedStrokes[open] >= 10) {
            const unmarked = $$(".mark-target:not(.marked)", panel);
            if (unmarked.length) {
              const centre = points.reduce(function (sum, sample) { return { x: sum.x + sample.x, y: sum.y + sample.y }; }, { x: 0, y: 0 });
              centre.x = points.length ? centre.x / points.length + canvasRect.left : canvasRect.left + canvasRect.width / 2;
              centre.y = points.length ? centre.y / points.length + canvasRect.top : canvasRect.top + canvasRect.height / 2;
              const target = unmarked.reduce(function (nearest, candidate) {
                const box = candidate.getBoundingClientRect();
                const distance = Math.hypot(centre.x - (box.left + box.width / 2), centre.y - (box.top + box.height / 2));
                return !nearest || distance < nearest.distance ? { node: candidate, distance: distance } : nearest;
              }, null).node;
              hinted.add(target.dataset.key);
              target.classList.add("hint-glow");
              failedStrokes[open] = 0;
              toast("A faint sheen reveals one phrase you have not yet found.");
            }
          } else {
            toast("The mark does not yet cover a recurring phrase. Try a steadier stroke across one complete phrase.");
          }
        }
      }
    }
    function updatePatternBoard() {
      const counts = { context: 0, time: 0, action: 0, place: 0 };
      excerpts.forEach(function (excerpt, excerptIndex) {
        excerpt.chinese.forEach(function (token, tokenIndex) {
          if (token[1] !== "none" && marked.has(excerptIndex + "-" + tokenIndex)) counts[token[1]] += 1;
        });
      });
      ["context", "time", "action", "place"].forEach(function (kind) {
        const slot = $('.patterns-board-v3 [data-kind="' + kind + '"]');
        slot.classList.toggle("visible", counts[kind] > 0);
        slot.classList.toggle("steady", counts[kind] > 1);
        slot.textContent = counts[kind] ? (kind === "context" ? "named person / succession link?" : kind === "time" ? "time / date?" : kind === "action" ? "accession action?" : "place / court setting?") : "";
      });
      setProgress(marked.size, targetTotal);
      if (marked.size === targetTotal) {
        $("#patterns-board-v3").classList.add("complete");
        setTimeout(completeLevel, 900);
      }
    }
    setProgress(0, targetTotal);
  }

  function renderJimmuGame() {
    const controller=new AbortController();archiveControls=controller;let finishTimer,hintTimer;
    controller.signal.addEventListener("abort",function(){clearTimeout(finishTimer);clearTimeout(hintTimer);},{once:true});
    levelFrame(
      "Use the reasoning paper and the two calendar rings to work out the year. Type the missing characters on the date slip, then drag the three phrases onto the open scroll.",
      "REASON · WRITE · ASSEMBLE · ROLL",
      '<div class="jimmu-desk"><aside id="chronology-year-hint" class="chronology-year-hint" role="status" hidden><b>辛酉 · Xinyou</b><span>The 601 CE anchor is a xinyou year. Counting back 1,260 years keeps the same year-sign.</span><button type="button" aria-label="Dismiss year hint">×</button></aside>' +
        '<section class="chronology-paper"><h3>What should the correct date be?</h3><p>Take the Suiko court year as the anchor. Count one long calendrical unit backward; retain the same sign in the sixty-year cycle.</p><div class="reasoning-clues"><div class="chronology-source-bank"><div class="chronology-slip" data-key="anchor" data-kind="anchor"><b>推古九年 · 601 CE</b><span>Ninth year of Empress Suiko’s reign.</span></div><div class="chronology-slip" data-key="rule" data-kind="rule"><b>一蔀 · 21 × 60 years</b><span>One long cycle: 21 sixty-year cycles, or 1,260 years.</span></div></div><div class="chronology-premise-grid"><div class="premise-slot drop-slot" data-accept="anchor"><b>ANCHOR YEAR</b></div><div class="premise-slot drop-slot" data-accept="rule"><b>CYCLICAL RULE</b></div></div></div><small>This puzzle models a scholarly reconstruction of the chronicle’s legendary chronology.</small></section>' +
        '<section class="calendar-on-desk" data-order-step="calendar"><h3>HEAVENLY STEMS · EARTHLY BRANCHES</h3><div class="cycle-compass" id="cycle-compass"><i class="cycle-pointer"></i><div class="cycle-ring stem-ring" id="stem-ring" tabindex="0" role="slider" aria-label="Heavenly stem" aria-valuemin="1" aria-valuemax="10"></div><div class="cycle-ring branch-ring" id="branch-ring" tabindex="0" role="slider" aria-label="Earthly branch" aria-valuemin="1" aria-valuemax="12"></div><div class="cycle-hub"><span id="cycle-readout">丙辰</span><small id="cycle-year"></small></div></div><p id="cycle-instruction">Drag the outer and inner rings. Match the anchor year at the pointer.</p></section>' +
        '<section class="vertical-page" data-order-step="draft"><div class="draft-scroll" id="draft-scroll"><button class="draft-roller left" type="button" aria-label="Pull the left scroll roller inward"><i></i></button><div class="draft-sheet"><h3>神武即位條 · 初稿</h3><div class="vertical-slots"><div class="drop-slot" data-accept="date"><b>TIME / DATE</b></div><div class="drop-slot" data-accept="action"><b>PERSON &amp; ACTION</b></div><div class="drop-slot" data-accept="place"><b>PLACE</b></div></div></div><button class="draft-roller right" type="button" aria-label="Pull the right scroll roller inward"><i></i></button><img class="finished-draft-roll" src="assets/archive-scroll-prop-v5.webp" alt="Rolled Jimmu accession draft"></div></section>' +
        '<section class="jimmu-block-bank" data-order-step="draft" id="jimmu-block-bank" aria-label="Draft phrase slips"><div class="jimmu-block date-writing-slip" data-key="date" data-kind="date" data-locked="true"><label><span class="sr-only">Missing year characters</span><input id="jimmu-year-input" aria-label="Missing year characters" placeholder="_____" autocomplete="off" spellcheck="false" size="3"><span>年春正月庚辰朔</span></label><small class="phrase-en">Year __, spring, first month, gengchen new moon</small><small id="date-slip-status" aria-live="polite">Type the missing two characters.</small></div></section>' +
      '</div>'
    );
    $('#chronology-year-hint button').addEventListener('click',function(){$('#chronology-year-hint').hidden=true;clearTimeout(hintTimer);});
    const stems = ["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
    const branches = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
    let stem=2,branch=4,premisePlaced=0,placed=0,rolled=false,completionQueued=false,composing=false;
    let premiseReady=false,aligned=false;
    const input=$("#jimmu-year-input"),dateSlip=$(".date-writing-slip");
    const blocks=[['action','天皇即帝位','The emperor assumes the throne'],['place','於橿原宮','At Kashihara Palace'],['decoy-a','有司奉幣','Officials present offerings'],['decoy-b','群臣朝賀','Ministers offer congratulations']];
    blocks.forEach(function(block){const item=document.createElement('div');item.className='jimmu-block';item.dataset.key=block[0];item.dataset.kind=block[0];item.innerHTML='<span class="phrase-zh" lang="zh">'+block[1]+'</span><small class="phrase-en">'+block[2]+'</small>';item.tabIndex=0;item.setAttribute('role','button');$("#jimmu-block-bank").append(item);});
    const desk=$('.jimmu-desk');let lastOrderNotice=0;
    function orderNotice(step){
      const access=window.NSChronologyDesk.access(step,premiseReady,aligned);
      if(access.allowed)return false;
      if(performance.now()-lastOrderNotice>400){toast(access.message,3200);window.NSAudio?.play('warning');lastOrderNotice=performance.now();}
      return true;
    }
    ['pointerdown','click','keydown','dragstart','dragover','drop','focusin','beforeinput'].forEach(function(type){
      desk.addEventListener(type,function(event){
        if(type==='keydown'&&!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
        const section=event.target.closest('[data-order-step]');
        if(section&&orderNotice(section.dataset.orderStep)){event.preventDefault();event.stopImmediatePropagation();}
      },{capture:true,signal:controller.signal});
    });
    function syncLocks(){
      desk.dataset.workflow=!premiseReady?'reasoning':!aligned?'calendar':'draft';
      $$('[data-order-step]',desk).forEach(function(section){
        const locked=!window.NSChronologyDesk.access(section.dataset.orderStep,premiseReady,aligned).allowed;
        section.dataset.stepLocked=String(locked);section.setAttribute('aria-disabled',String(locked));
        $$('[tabindex],button,input',section).forEach(function(control){
          control.setAttribute('aria-disabled',String(locked));
          control.tabIndex=locked?-1:0;
          if(control===input)control.disabled=locked;
        });
      });
      if(dateSlip.classList.contains('placed'))input.tabIndex=-1;
    }
    function mod(value,length){return (value%length+length)%length;}
    function buildRing(element,values,radius){values.forEach(function(value,index){const cell=document.createElement('span');cell.className='cycle-cell';cell.textContent=value;cell.style.setProperty('--angle',index*360/values.length+'deg');cell.style.setProperty('--radius',radius+'px');element.append(cell);});}
    buildRing($("#stem-ring"),stems,128);buildRing($("#branch-ring"),branches,84);
    function dateReady(){return aligned&&window.NSChronologyDesk.validYear(input.value,composing);}
    function syncDate(){
      const ready=dateReady();
      dateSlip.draggable=ready&&!dateSlip.classList.contains('placed');
      dateSlip.dataset.locked=String(!ready);dateSlip.classList.toggle('year-written',ready);
      $("#date-slip-status").textContent=ready?'Year written · ready to place':input.value.trim()?'Check the year against your reasoning.':'Type the missing two characters.';
      update();
    }
    input.addEventListener('compositionstart',function(){composing=true;syncDate();});
    input.addEventListener('compositionend',function(){composing=false;syncDate();});input.addEventListener('input',syncDate);
    ['click','pointerdown','keydown'].forEach(function(type){input.addEventListener(type,function(event){event.stopPropagation();});});
    dateSlip.addEventListener('dragstart',function(event){if(!dateReady()||event.target===input){event.preventDefault();event.stopImmediatePropagation();}},{capture:true});
    dateSlip.addEventListener('click',function(event){if(!dateReady()){event.stopImmediatePropagation();if(event.target!==input)input.focus();}},{capture:true});
    function updateWheel(){
      [[$('#stem-ring'),stems,stem],[$('#branch-ring'),branches,branch]].forEach(function(entry){entry[0].style.setProperty('--rotation',-entry[2]*360/entry[1].length+'deg');entry[0].setAttribute('aria-valuenow',entry[2]+1);entry[0].setAttribute('aria-valuetext',entry[1][entry[2]]);$$('.cycle-cell',entry[0]).forEach(function(cell,index){cell.classList.toggle('selected',index===entry[2]);});});
      $('#cycle-readout').textContent=stems[stem]+branches[branch];
      const year=window.NSChronologyDesk.matchYear(stem,branch);
      $('#cycle-year').textContent=year===null?'UNPAIRED SIGNS':year+' CE';
      aligned=premiseReady&&year===601;
      $('#cycle-compass').classList.toggle('aligned',aligned);
      $('#cycle-instruction').textContent=aligned?'The anchor and cycle agree. Write the year on the date slip.':'Drag the outer and inner rings. Match the anchor year at the pointer.';
      syncLocks();syncDate();
    }
    function bindRing(element,values,getIndex,setIndex){
      let dragging=false,startAngle=0,startRotation=0;
      function angle(event){const r=element.getBoundingClientRect();return Math.atan2(event.clientY-r.top-r.height/2,event.clientX-r.left-r.width/2)*180/Math.PI;}
      element.addEventListener('pointerdown',function(event){if(orderNotice('calendar'))return;dragging=true;startAngle=angle(event);startRotation=-getIndex()*360/values.length;element.setPointerCapture(event.pointerId);element.classList.add('dragging');});
      element.addEventListener('pointermove',function(event){if(dragging)element.style.setProperty('--rotation',startRotation+angle(event)-startAngle+'deg');});
      function finish(event){if(!dragging)return;dragging=false;element.classList.remove('dragging');try{element.releasePointerCapture(event.pointerId);}catch(error){}setIndex(mod(Math.round(-(startRotation+angle(event)-startAngle)/(360/values.length)),values.length));window.NSAudio?.play('wheel');updateWheel();}
      element.addEventListener('pointerup',finish);element.addEventListener('pointercancel',finish);
      element.addEventListener('keydown',function(event){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();if(orderNotice('calendar'))return;window.NSAudio?.play('wheel');setIndex(mod(getIndex()+(['ArrowRight','ArrowUp'].includes(event.key)?1:-1),values.length));updateWheel();});
    }
    bindRing($('#stem-ring'),stems,function(){return stem;},function(value){stem=value;});bindRing($('#branch-ring'),branches,function(){return branch;},function(value){branch=value;});
    bindPickPlace($('.game-board'),'.chronology-slip','.premise-slot',function(item,slot){return item.dataset.kind===slot.dataset.accept;},function(){premisePlaced++;premiseReady=premisePlaced===2;if(premiseReady){const hint=$('#chronology-year-hint');hint.hidden=false;hintTimer=setTimeout(function(){hint.hidden=true;},6500);}updateWheel();});
    bindPickPlace($('.game-board'),'.jimmu-block','.vertical-slots .drop-slot',function(item,slot){return aligned&&item.dataset.kind===slot.dataset.accept&&(item.dataset.kind!=='date'||dateReady());},function(item){placed++;if(item===dateSlip){input.readOnly=true;input.tabIndex=-1;dateSlip.innerHTML='<span class="draft-date-copy">'+input.value.trim()+'年春正月庚辰朔</span>';}if(placed===3){$('#draft-scroll').classList.add('ready');}update();},function(item){return item.dataset.kind==='date'&&!dateReady()?'Write the missing year characters first.':'That phrase belongs in a different field.';});
    function bindDraftRoller(roller, side) {
      let dragging = false;
      function setRoll(event) {
        const scroll = $("#draft-scroll");
        const rect = scroll.getBoundingClientRect();
        const distance = side === "left" ? event.clientX - rect.left : rect.right - event.clientX;
        const progress = Math.max(0, Math.min(100, distance / (rect.width / 2) * 100));
        scroll.style.setProperty("--roll-offset", (progress * .43) + "%");
        scroll.style.setProperty("--sheet-inset", (progress * .48) + "%");
        scroll.style.setProperty("--draft-fade", Math.max(0, 1 - progress / 88));
        if (progress >= 94 && !rolled) {
          rolled = true;
          window.NSAudio?.play("scroll");
          scroll.classList.add("rolled");
          update();
        }
      }
      roller.addEventListener("pointerdown", function (event) {
        if(orderNotice("draft"))return;
        if (placed < 3) return toast("Complete the three information fields before rolling the draft.");
        dragging = true;
        roller.classList.add("dragging");
        roller.setPointerCapture(event.pointerId);
        setRoll(event);
      });
      roller.addEventListener("pointermove", function (event) { if (dragging) setRoll(event); });
      function finish(event) {
        if (!dragging) return;
        dragging = false;
        roller.classList.remove("dragging");
        try { roller.releasePointerCapture(event.pointerId); } catch (error) {}
      }
      roller.addEventListener("pointerup", finish);
      roller.addEventListener("pointercancel", finish);
    }
    bindDraftRoller($(".draft-roller.left"), "left");
    bindDraftRoller($(".draft-roller.right"), "right");
    function update(){
      const done=premisePlaced+(aligned?1:0)+(dateReady()?1:0)+placed+(rolled?1:0);
      setProgress(done,8);
      if(done===8&&!completionQueued){completionQueued=true;finishTimer=setTimeout(completeLevel,1300);}
    }
    updateWheel();syncDate();
  }

  function renderScrollGame() {
    levelFrame(
      "Read each scroll, roll it closed, then drag it onto the upper board in the chronicle’s order. Unsorted scrolls may be returned to the desk.", "",
      '<div class="collation-desk volume-sort-desk" id="volume-sort-desk"><section class="collation-sorting" aria-label="Chronicle sorting board"><h3>THIRTY VOLUMES · CHRONICLE ORDER</h3><div class="collation-positions" id="volume-positions"></div></section>' +
      '<section class="collation-table" id="volume-table" aria-label="Writing desk"><div class="collation-roll-bank" id="volume-roll-bank" aria-label="Scroll groups on the desk"></div><div class="collation-reader" id="volume-reader" aria-label="Central scroll reading area"></div><div class="collation-inkstone" aria-hidden="true"><i></i></div><div class="volume-brush-rest" aria-hidden="true"><img src="assets/shosoin-brush-v2.webp" alt=""></div></section>' +
      '<div class="collation-footer"><p id="volume-sort-status" aria-live="polite">Scrolls read 0/7 · Arranged 0/7</p><button class="game-button" id="volume-sort-check">Check order</button></div></div>'
    );
    const groups = [
      ["g1", "Volumes 1–2", "Mythic time", "Divine ancestors", "Divine-age narratives", "Begins the sacred origin of the line", "Followed by Jimmu"],
      ["g2", "Volume 3", "Founding reign", "Emperor Jimmu", "Eastern expedition and accession", "Follows the Divine Age", "Before successive early reigns"],
      ["g3", "Volumes 4–13", "Early reigns", "Suizei to Seimu", "Early successive emperors", "After Jimmu", "Before the middle reigns"],
      ["g4", "Volumes 14–21", "Middle reigns", "Chūai to Yūryaku", "Succession and court events", "After the early reigns", "Before Suiko"],
      ["g5", "Volumes 22–27", "Historicizing court", "Suiko to Tenji", "Court and external relations", "After the middle reigns", "Before Tenmu"],
      ["g6", "Volumes 28–29", "Near-compilation past", "Emperor Tenmu", "Tenmu’s reign", "After Tenji", "Before Jitō"],
      ["g7", "Volume 30", "Near-compilation past", "Empress Jitō", "Final reign in the chronicle", "After Tenmu", "Closes the thirty volumes"]
    ];
    const scramble = ["g5", "g2", "g7", "g3", "g1", "g6", "g4"];
    const bank = $("#volume-roll-bank"), reader = $("#volume-reader"), board = $("#volume-positions");
    const slots = [], rolls = [], read = new Set();
    let selected = null, moving = false, dragKey = null;
    groups.forEach(function (data, index) {
      const slot = document.createElement("div");
      slot.className = "collation-position";
      slot.dataset.position = index;
      slot.setAttribute("role", "button");
      slot.tabIndex = 0;
      slot.setAttribute("aria-label", "Scroll position " + (index + 1));
      board.append(slot);
      slots.push(slot);
    });
    scramble.forEach(function (key, index) {
      const data = groups.find(function (group) { return group[0] === key; });
      const roll = document.createElement("article");
      roll.className = "collation-roll";
      roll.dataset.key = key;
      roll.dataset.location = "desk";
      roll.style.setProperty("--desk-index", index);
      roll.draggable = true;
      roll.innerHTML = '<button class="collation-roll-cover" aria-label="Read scroll group ' + (index + 1) + '"><i></i></button><div class="collation-open-paper"><h3>' + data[1] + '</h3><p class="volume-period">' + data[2] + '</p><h4>' + data[3] + '</h4><p class="volume-core">' + data[4] + '</p><p class="volume-relation">' + data[5] + ' · ' + data[6] + '</p><div class="collation-reading-actions"><button class="collation-roll-close" type="button">Roll closed</button></div></div><button class="collation-reading-roller left" aria-label="Pull left roller inward to close"></button><button class="collation-reading-roller right" aria-label="Pull right roller inward to close"></button>';
      bank.append(roll);
      rolls.push(roll);
      $(".collation-roll-cover", roll).addEventListener("click", function (event) {
        event.stopPropagation();
        if (moving) return;
        const current = reader.querySelector(".collation-roll");
        if (current && current !== roll) {
          if (current.classList.contains("is-open")) return toast("Roll the open scroll closed before taking another.");
          bank.append(current);
          current.dataset.location = "desk";
        }
        if (roll.parentElement !== reader) roll._origin = roll.parentElement;
        reader.append(roll);
        roll.dataset.location = "reader";
        roll.classList.add("is-reading");
        roll.draggable = false;
        select(null);
        read.add(key);
        // Commit the closed geometry before starting the transition, so a quick
        // close action cannot race a pending animation-frame callback.
        roll.getBoundingClientRect();
        roll.classList.add("is-open");
        update();
      });
      $(".collation-roll-close", roll).addEventListener("click", function () { close(roll); });
      $$(".collation-reading-roller", roll).forEach(function (roller) {
        let start = null;
        roller.addEventListener("pointerdown", function (event) {
          if (!roll.classList.contains("is-open")) return;
          start = event.clientX;
          roller.setPointerCapture(event.pointerId);
          event.preventDefault();
        });
        roller.addEventListener("pointermove", function (event) {
          if (start === null) return;
          const delta = roller.classList.contains("left") ? event.clientX - start : start - event.clientX;
          const fold = Math.max(0, Math.min(.46, delta / roll.clientWidth));
          roll.style.setProperty("--fold", fold * 100 + "%");
          if (fold > .32) { start = null; close(roll); }
        });
        function release() { start = null; if (roll.classList.contains("is-open")) roll.style.removeProperty("--fold"); }
        roller.addEventListener("pointerup", release);
        roller.addEventListener("pointercancel", release);
      });
      roll.addEventListener("dragstart", function (event) {
        if (moving || roll.classList.contains("is-open")) return event.preventDefault();
        dragKey = key;
        event.dataTransfer.setData("text/plain", key);
        event.dataTransfer.effectAllowed = "move";
        select(roll);
      });
      roll.addEventListener("dragend", function () { dragKey = null; });
    });
    function select(roll) {
      selected = roll;
      rolls.forEach(function (item) { item.classList.toggle("is-selected", item === roll); });
    }
    function close(roll) {
      if (moving || !roll.classList.contains("is-open")) return;
      moving = true;
      roll.style.removeProperty("--fold");
      roll.classList.remove("is-open");
      setTimeout(function () {
        if (!roll.isConnected) return;
        roll.classList.remove("is-reading");
        roll.draggable = true;
        if (roll._origin && roll._origin.classList.contains("collation-position")) {
          roll._origin.append(roll);
          roll.dataset.location = "board";
        }
        moving = false;
        select(roll);
        update();
      }, 540);
    }
    function place(roll, destination) {
      if (!roll || moving || reader.querySelector(".is-reading")) return;
      if (destination === bank && roll.dataset.location === "board") return;
      if (destination !== bank && !read.has(roll.dataset.key)) return toast("Read this scroll before adding it to the chronicle.");
      const occupant = destination === bank ? null : destination.querySelector(".collation-roll");
      if (occupant && occupant !== roll) {
        if (roll.parentElement.classList.contains("collation-position")) roll.parentElement.append(occupant);
        else return toast("Use a free position, or swap two scrolls already on the board.");
      }
      destination.append(roll);
      roll.classList.remove("is-reading");
      roll.dataset.location = destination === bank ? "desk" : "board";
      select(null);
      update();
    }
    function bindDestination(element, destination) {
      element.addEventListener("dragover", function (event) { if (dragKey) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } });
      element.addEventListener("drop", function (event) {
        event.preventDefault(); event.stopPropagation();
        const key = event.dataTransfer.getData("text/plain");
        place(rolls.find(function (roll) { return roll.dataset.key === key; }), destination);
        dragKey = null;
      });
      element.addEventListener("click", function (event) { if (selected && !event.target.closest(".collation-roll,button")) place(selected, destination); });
      element.addEventListener("keydown", function (event) { if (selected && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); place(selected, destination); } });
    }
    slots.forEach(function (slot) { bindDestination(slot, slot); });
    bindDestination($("#volume-table"), bank);
    function correctCount() { return slots.filter(function (slot, index) { return slot.firstElementChild && slot.firstElementChild.dataset.key === groups[index][0]; }).length; }
    function update() {
      const arranged = slots.filter(function (slot) { return slot.firstElementChild; }).length;
      $("#volume-sort-status").textContent = "Scrolls read " + read.size + "/7 · Arranged " + arranged + "/7";
      setProgress(arranged, 7);
    }
    $("#volume-sort-check").addEventListener("click", function () {
      if (moving || reader.querySelector(".is-reading")) return toast("Roll the open scroll closed first.");
      if (read.size < 7 || slots.some(function (slot) { return !slot.firstElementChild; })) return toast("Read and arrange all seven scroll groups first.");
      if (correctCount() < 7) return toast("The sequence is not complete. Reopen the scrolls to compare their reigns and relationships, then swap them on the board.", 3500);
      board.classList.add("complete");
      completeLevel();
    });
    update();
  }

  function bindTraceCanvas(canvas, onComplete, color) {
    const context = canvas.getContext("2d");
    context.strokeStyle = color || "#9b332d";
    context.lineWidth = 7;
    context.lineCap = "round";
    let drawing = false;
    let last = null;
    let distance = 0;
    function point(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
    }
    canvas.addEventListener("pointerdown", function (event) {
      drawing = true;
      last = point(event);
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!drawing) return;
      const current = point(event);
      distance += Math.hypot(current.x - last.x, current.y - last.y);
      context.beginPath();
      context.moveTo(last.x, last.y);
      context.lineTo(current.x, current.y);
      context.stroke();
      last = current;
      if (distance > canvas.width * 0.58 && !canvas.dataset.done) {
        canvas.dataset.done = "true";
        canvas.classList.add("done");
        onComplete();
      }
    });
    canvas.addEventListener("pointerup", function () { drawing = false; });
    canvas.addEventListener("pointercancel", function () { drawing = false; });
  }

  function renderContinuityGame() {
    const engine = window.NSScrollRealm;
    const realm = engine.create({ cols: 24, rows: 10, saved: state.toneriRealm });
    const controller = new AbortController();
    archiveControls = controller;
    const timers = new Set();
    let started = false, paused = false, noticeBusy = false, noticeQueue = [];
    levelFrame(
      "Phase II · Guide Prince Toneri through the scroll with arrow keys or WASD. Gather one era at a time. Crossing an edge brings you safely to the opposite side. Space pauses the journey.", "",
      '<div class="realm-layout"><aside class="realm-volumes" aria-label="Five compiled narrative blocks"><h3>COMPILED BLOCKS</h3><div id="realm-blocks"></div></aside>' +
      '<section class="realm-play"><div class="realm-current"><div><span id="realm-era-number"></span><h3 id="realm-era-name"></h3></div><div><span id="realm-counter"></span><button id="realm-pause" class="game-button secondary" type="button">Pause</button></div></div>' +
      '<div class="realm-notice" id="realm-notice" aria-live="polite" aria-atomic="true"><span>THE CHRONICLE WITHIN</span><p>Gather the fragments of each era to compile its narrative.</p></div>' +
      '<div class="realm-scroll realm-unfurl"><i class="realm-scroll-rod left" aria-hidden="true"></i><div id="realm-grid" class="realm-grid" role="application" tabindex="0" aria-label="Scroll grid. Move Prince Toneri with arrow keys or WASD; Space pauses."><div id="realm-trail" aria-hidden="true"></div><div id="realm-fragments"></div><div class="realm-player" id="realm-player" aria-label="Prince Toneri"><img src="assets/toneri-walker.svg" alt="Prince Toneri"></div></div><i class="realm-scroll-rod right" aria-hidden="true"></i>' +
      '<div class="realm-arrival" id="realm-arrival"><div class="realm-arrival-figure"><img src="assets/toneri-walker.svg" alt="Prince Toneri"><span class="realm-speech">It seems I must collect every fragment to get out.</span></div><p class="eyebrow">TASK 07 · PHASE II</p><h3>Inside the Chronicle</h3><p>Gather each era to compile five complete blocks.</p><button class="game-button" id="realm-start">Start</button></div>' +
      '<div class="realm-paused" id="realm-paused" hidden><span>Journey paused</span></div></div>' +
      '<div class="realm-controls"><p>ARROW KEYS / WASD · TURN &nbsp; SPACE · PAUSE<br><small>No lives lost. Edges wrap. The ink trail never blocks your path.</small></p><div class="realm-direction-pad" aria-label="Direction controls"><button data-dx="0" data-dy="-1" aria-label="Move up">↑</button><button data-dx="-1" data-dy="0" aria-label="Move left">←</button><button data-dx="0" data-dy="1" aria-label="Move down">↓</button><button data-dx="1" data-dy="0" aria-label="Move right">→</button></div></div></section></div>'
    );
    const grid = $("#realm-grid");
    grid.style.setProperty("--cols", realm.snapshot().cols);
    grid.style.setProperty("--rows", realm.snapshot().rows);
    engine.stages.forEach(function (stage, index) {
      const card = document.createElement("article");
      card.className = "realm-block";
      card.dataset.level = index;
      card.innerHTML = '<span class="realm-block-number">L' + (index + 1) + '</span><div class="realm-block-title"></div><p class="realm-block-theme"></p><div class="realm-block-pips" aria-label="Fragment collection"></div>';
      stage.fragments.forEach(function () { const pip = document.createElement("i"); $(".realm-block-pips", card).append(pip); });
      $("#realm-blocks").append(card);
    });
    function after(fn, delay) {
      const timer = setTimeout(function () { timers.delete(timer); if (!controller.signal.aborted) fn(); }, delay);
      timers.add(timer);
    }
    function save() { state.toneriRealm = realm.serialize(); saveState(); }
    function blocked() { return paused || document.hidden || !$("#level-screen").classList.contains("active") || $("#game-menu").open || $("#sources-dialog").open || !$("#briefing-modal").hidden; }
    function announce(item) {
      noticeQueue.push(item);
      if (!noticeBusy) nextNotice();
    }
    function nextNotice() {
      if (!noticeQueue.length) {
        noticeBusy = false;
        $("#realm-notice").innerHTML = '<span>THE CHRONICLE WITHIN</span><p>Gather the fragments of the current era. Completed blocks remain in the left column.</p>';
        return;
      }
      noticeBusy = true;
      const item = noticeQueue.shift(), box = $("#realm-notice");
      box.className = "realm-notice " + (item.merge ? "is-merge" : "is-fragment");
      box.innerHTML = '<span>' + item.caption + '</span><strong>' + item.title + '</strong><p' + (item.merge ? ' class="realm-merge-zh" lang="zh"' : '') + '>' + item.body + '</p>';
      after(function () { box.classList.remove("is-fragment", "is-merge"); nextNotice(); }, 2800);
    }
    function position(node, p) {
      node.style.left = p.x * 100 / realm.snapshot().cols + "%";
      node.style.top = p.y * 100 / realm.snapshot().rows + "%";
    }
    function draw() {
      const view = realm.snapshot(), stage = engine.stages[view.level];
      const player = $("#realm-player");
      player.classList.toggle("is-wrapping", player.dataset.x !== undefined && (Math.abs(Number(player.dataset.x) - view.player.x) > 1 || Math.abs(Number(player.dataset.y) - view.player.y) > 1));
      position(player, view.player);
      player.dataset.x = view.player.x; player.dataset.y = view.player.y;
      player.dataset.facing = view.direction.x < 0 ? "left" : view.direction.x > 0 ? "right" : "forward";
      const fragmentLayer = $("#realm-fragments");
      fragmentLayer.replaceChildren();
      view.fragments.forEach(function (fragment) {
        const node = document.createElement("span");
        node.className = "realm-fragment";
        node.setAttribute("aria-label", "Narrative fragment");
        node.dataset.x = fragment.x; node.dataset.y = fragment.y;
        node.innerHTML = '<i>文</i>';
        position(node, fragment);
        fragmentLayer.append(node);
      });
      const trail = $("#realm-trail"); trail.replaceChildren();
      view.trail.forEach(function (p, index) { const node = document.createElement("i"); node.className = "realm-ink-trail"; node.style.opacity = String(.28 - index * .03); position(node, p); trail.append(node); });
      $("#realm-era-number").textContent = "L" + (view.level + 1) + " · " + (view.merging ? "COMPILING" : "COLLECTING");
      $("#realm-era-name").textContent = stage.name;
      $("#realm-counter").textContent = view.found.length + " / " + stage.fragments.length + " fragments";
      $$(".realm-block").forEach(function (card, index) {
        const complete = index < view.completed, active = index === view.level && !complete;
        card.classList.toggle("is-complete", complete);
        card.classList.toggle("is-active", active);
        card.setAttribute("aria-label", complete ? engine.stages[index].name + ": compiled" : "L" + (index + 1) + ": " + (active ? "collecting" : "locked"));
        $(".realm-block-title", card).innerHTML = complete ? '<b lang="en">' + engine.stages[index].name + '</b><span lang="zh">' + engine.stages[index].block + '</span>' : '';
        $(".realm-block-theme", card).textContent = complete ? engine.stages[index].theme : '';
        $$(".realm-block-pips i", card).forEach(function (pip, id) { pip.classList.toggle("filled", complete || (active && view.found.includes(id))); });
      });
      setProgress(view.completed, 5);
      grid.classList.toggle("is-merging", view.merging);
    }
    function finishStage() {
      const view = realm.snapshot(), stage = engine.stages[view.level];
      window.NSAudio?.play("merge");
      announce({ merge: true, caption: "COMPILER’S NOTE · L" + (view.level + 1), title: stage.review, body: stage.note });
      save();
      // Hold this era on screen while the fragments become one compiled block.
      after(function advanceWhenVisible() {
        if (blocked()) return after(advanceWhenVisible, 300);
        if (noticeBusy) return after(advanceWhenVisible, 200);
        realm.advance(); save(); draw();
        if (realm.snapshot().won) completeLevel();
      }, 1400);
    }
    function step() {
      if (!started || blocked()) return;
      const event = realm.move();
      if (event) {
        window.NSAudio?.play("collect");
        const fragment = engine.stages[event.level].fragments[event.id];
        announce({ caption: fragment[3] + " · " + fragment[0], title: fragment[1], body: fragment[2] });
        save();
      }
      draw();
      if (event && event.merged) finishStage();
    }
    function start() {
      if (started) return;
      started = true;
      $("#realm-arrival").hidden = true;
      grid.classList.add("is-moving");
      grid.focus({ preventScroll: true });
      if (realm.snapshot().won) completeLevel();
    }
    function togglePause() {
      if (!started) return;
      paused = !paused;
      $("#realm-pause").textContent = paused ? "Resume" : "Pause";
      $("#realm-pause").setAttribute("aria-pressed", String(paused));
      $("#realm-paused").hidden = !paused;
      grid.classList.toggle("is-moving", !paused);
    }
    $("#realm-start").addEventListener("click", start);
    $("#realm-pause").addEventListener("click", togglePause);
    const keys = { ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1], ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0] };
    document.addEventListener("keydown", function (event) {
      if (!$("#level-screen").classList.contains("active") || $("#game-menu").open || $("#sources-dialog").open || !$("#briefing-modal").hidden) return;
      if (event.code === "Space" && event.target.tagName !== "BUTTON") { event.preventDefault(); if (!event.repeat) togglePause(); return; }
      const direction = keys[event.key] || keys[event.key.toLowerCase()];
      if (!direction || !started) return;
      event.preventDefault();
      realm.turn(direction[0], direction[1]);
    }, { signal: controller.signal });
    $$(".realm-direction-pad button").forEach(function (button) { button.addEventListener("click", function () { if (!started) start(); realm.turn(Number(button.dataset.dx), Number(button.dataset.dy)); }); });
    let touchStart = null;
    grid.addEventListener("pointerdown", function (event) { touchStart = { x: event.clientX, y: event.clientY }; grid.setPointerCapture(event.pointerId); });
    grid.addEventListener("pointerup", function (event) {
      if (!touchStart) return;
      const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
      touchStart = null;
      if (Math.hypot(dx,dy) < 15) return;
      realm.turn(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0);
    });
    const tick = setInterval(step, 340);
    controller.signal.addEventListener("abort", function () { clearInterval(tick); timers.forEach(clearTimeout); timers.clear(); noticeQueue = []; save(); }, { once: true });
    draw();
  }

  function renderPresentationGame() {
    const controller = new AbortController();
    archiveControls = controller;
    window.NSCourtCeremony.render({
      frame: levelFrame,
      progress: setProgress,
      controller: controller,
      complete: function () { completeLevel(); $("#victory-modal").hidden = true; },
      outcome: showEnding,
      route: function () { renderRoute(); showScreen("route-screen"); }
    });
  }

  $("#new-game").addEventListener("click", function () { showScreen("mode-screen"); });
  $("#game-menu-toggle").addEventListener("click", function () {
    $("#menu-task-map").disabled = !currentRole;
    $("#menu-change-role").hidden = sessionMode === "full";
    $("#game-menu").showModal();
  });
  $("#close-game-menu").addEventListener("click", function () { $("#game-menu").close(); });
  $("#menu-resume").addEventListener("click", function () { $("#game-menu").close(); });
  $("#menu-main").addEventListener("click", function () { showScreen("title-screen"); });
  $("#menu-task-map").addEventListener("click", function () { if (currentRole) { renderRoute(); showScreen("route-screen"); } });
  $("#menu-change-role").addEventListener("click", function () { renderRoles(); $("#role-dossier").hidden = true; showScreen("role-screen"); });
  $("#menu-sources").addEventListener("click", function () { $("#game-menu").close(); $("#sources-dialog").showModal(); });
  $("#start-full").addEventListener("click", function () { startFullMode(true); });
  $("#start-role-mode").addEventListener("click", function () {
    sessionMode = "role";
    state.mode = "role";
    renderRoles();
    showScreen("role-screen");
  });
  $("#continue-game").addEventListener("click", function () {
    if (!state.lastRole) return;
    sessionMode = state.mode || "role";
    currentRole = state.lastRole;
    renderRoute(currentRole);
    showScreen("route-screen");
  });
  $("#open-sources").addEventListener("click", function () { $("#sources-dialog").showModal(); });
  $$('[data-action="home"]').forEach(function (button) { button.addEventListener("click", function () { showScreen("title-screen"); }); });
  $("#close-dossier").addEventListener("click", function () { $("#role-dossier").hidden = true; });
  $("#start-route").addEventListener("click", function () { if (dossierRole) startRoute(dossierRole, true); });
  $("#change-role").addEventListener("click", function () { renderRoles(); $("#role-dossier").hidden = true; showScreen("role-screen"); });
  $("#exit-level").addEventListener("click", function () { renderRoute(); showScreen("route-screen"); });
  $("#victory-map").addEventListener("click", function () { renderRoute(); showScreen("route-screen"); });
  $("#victory-next").addEventListener("click", function () {
    $("#victory-modal").hidden = true;
    if (currentStage < 2) launchStage(currentStage + 1);
    else if (sessionMode === "full" && currentRole !== "toneri") advanceFullMode();
    else showEnding();
  });
  $("#begin-simulation").addEventListener("click", function () { $("#briefing-modal").hidden = true; });
  $("#ending-menu").addEventListener("click", function () { showScreen("title-screen"); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && ($("#game-menu").open || $("#sources-dialog").open)) return;
    if (event.key === "Escape" && $("#level-screen").classList.contains("active")) {
      renderRoute();
      showScreen("route-screen");
    }
  });

  updateContinue();
  renderRoles();
  window.__NSGame = {
    showLevel: function (role, index) { currentRole = role; sessionMode = "role"; state.progress[role] = Math.max(state.progress[role], index); launchStage(index); },
    complete: completeLevel,
    reset: function () { localStorage.removeItem(SAVE_KEY); state = loadState(); updateContinue(); showScreen("title-screen"); }
  };
}());
