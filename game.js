const roles = {
  oshima: {
    name: "Nakatomi no Ōshima", jp: "中臣大嶋", title: "Recording Scribe", year: "681 · TENMU 10",
    fact: "Emperor Tenmu ordered princes and officials to establish the imperial genealogies and record ancient matters. The chronicle states that Ōshima personally took up the brush.",
    goal: "Record myths, compare variant traditions, and organize the narrated imperial lineage as source material for later compilers.",
    stages: [
      { no: "01", title: "Record Ancient Traditions", type: "record", output: "Record of Ancient Matters" },
      { no: "02", title: "Compare Variant Accounts", type: "compare", output: "Collation preserving variant traditions" },
      { no: "03", title: "Map the Imperial Lineage", type: "lineage", output: "Narrated imperial lineage map" }
    ],
    ending: {
      date: "681 · RECORDING STAGE", title: "Source materials prepared",
      copy: "Ōshima’s route ends with recorded source material for later court historians. It does not end with a presentation to the throne."
    }
  },
  kiyohito: {
    name: "Ki no Kiyohito", jp: "紀清人", title: "Commissioned Historian", year: "714 · WADŌ 7",
    fact: "The Shoku Nihongi records that Ki no Kiyohito and Miyake no Fujimaro were ordered to compile a national history.",
    goal: "Gather several kinds of evidence, identify the structure of Chinese imperial annals, and organize Japanese material as chronological court history.",
    stages: [
      { no: "04", title: "Search the Archive", type: "archive", output: "Jimmu accession source packet" },
      { no: "05", title: "Find the Imperial Annal Pattern", type: "rulers", output: "Time + action + place template" },
      { no: "06", title: "Enter Jimmu into the Chronicle", type: "jimmu", output: "Chronological Jimmu accession entry" }
    ],
    ending: {
      date: "714 · COMPILATION STAGE", title: "An annal entry prepared",
      copy: "Kiyohito’s route ends with materials organized as a chronological national-history entry. It does not end with a presentation to the throne."
    }
  },
  toneri: {
    name: "Prince Toneri", jp: "舍人親王", title: "Chief Compiler and Presenter", year: "720 · YŌRŌ 4",
    fact: "The Shoku Nihongi records that Prince Toneri compiled the Nihon-gi by imperial command and presented thirty volumes together with one volume of genealogy.",
    goal: "Arrange the complete chronicle, connect its constructed imperial continuity, and assemble the official court presentation.",
    stages: [
      { no: "07", title: "Arrange the Scroll Groups", type: "scrolls", output: "Complete thirty-volume structure" },
      { no: "08", title: "Connect the Imperial Line", type: "continuity", output: "Imperial continuity long scroll" },
      { no: "09", title: "Complete and Present the Chronicle", type: "present", output: "Official court presentation completed" }
    ],
    ending: {
      date: "720 · YŌRŌ 4, FIFTH MONTH", title: "Chronicle presented to court",
      copy: "Thirty textual volumes and one volume of genealogy have been assembled and presented. The genealogy is now lost."
    }
  }
};

const $ = selector => document.querySelector(selector);
const screens = [...document.querySelectorAll(".screen")];
const SAVE_KEY = "nihon-shoki-game-v4";
let state = loadState();
let dossierRole = null;
let currentRole = null;
let currentStage = 0;
let levelSolved = false;
let toastTimer = null;
let pickedItem = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && saved.progress) return saved;
  } catch {}
  return { lastRole: null, progress: { oshima: 0, kiyohito: 0, toneri: 0 } };
}

function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  updateContinue();
}

function showScreen(id) {
  screens.forEach(screen => screen.classList.toggle("active", screen.id === id));
  $("#victory-modal").hidden = true;
}

function updateContinue() {
  $("#continue-game").disabled = !state.lastRole;
  $("#continue-game").textContent = state.lastRole ? `Continue · ${roles[state.lastRole].name}` : "Continue";
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1900);
}

function shuffle(items) {
  return [...items].sort((a, b) => ((a.charCodeAt(0) * 17) % 11) - ((b.charCodeAt(0) * 17) % 11));
}

function renderRoles() {
  const grid = $("#role-grid");
  grid.replaceChildren();
  Object.entries(roles).forEach(([id, role]) => {
    const card = document.createElement("article");
    card.className = "role-card";
    card.innerHTML = `
      <div class="role-image" aria-hidden="true"></div><span class="jp-name">${role.jp}</span>
      <div class="role-card-copy"><span>${role.year}</span><h3>${role.name}</h3><p>${role.title}</p></div>
      <button class="role-card-button" aria-label="Inspect ${role.name}"></button>`;
    card.querySelector("button").addEventListener("click", () => openDossier(id));
    grid.append(card);
  });
}

function openDossier(id) {
  dossierRole = id;
  const role = roles[id];
  $("#dossier-date").textContent = role.year;
  $("#dossier-name").textContent = role.name;
  $("#dossier-title").textContent = role.title;
  $("#dossier-fact").textContent = role.fact;
  const list = $("#dossier-stages");
  list.replaceChildren(...role.stages.map(stage => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${stage.no}</span>${stage.title}`;
    return li;
  }));
  $("#role-dossier").hidden = false;
}

function startRoute(id, reset = true) {
  currentRole = id;
  state.lastRole = id;
  if (reset) state.progress[id] = 0;
  saveState();
  renderRoute(id);
  showScreen("route-screen");
}

function renderRoute(id = currentRole) {
  currentRole = id;
  const role = roles[id];
  const progress = state.progress[id];
  $("#route-role").textContent = `${role.name.toUpperCase()} · ${role.year}`;
  $("#route-title").textContent = role.title;
  $("#route-goal").textContent = role.goal;
  $("#route-portrait").dataset.role = id;
  const map = $("#route-map");
  map.replaceChildren();
  role.stages.forEach((stage, index) => {
    const complete = index < progress;
    const locked = index > progress || progress >= 3 && false;
    const node = document.createElement("article");
    node.className = `stage-node${complete ? " complete" : ""}${locked ? " locked" : ""}`;
    const status = complete ? "REPLAY" : locked ? "LOCKED" : "ENTER TASK";
    node.innerHTML = `
      <span class="stage-seal">${complete ? "✓" : stage.no}</span>
      <div><h3>${stage.title}</h3><p>${stage.output}</p></div>
      <button ${locked ? "disabled" : ""}>${status}</button>`;
    node.querySelector("button").addEventListener("click", () => launchStage(index));
    map.append(node);
  });
  if (progress >= 3) {
    const outcome = document.createElement("button");
    outcome.className = "game-button";
    outcome.textContent = currentRole === "toneri" ? "View court presentation" : "View route outcome";
    outcome.addEventListener("click", showEnding);
    map.append(outcome);
  }
}

function launchStage(index) {
  if (!currentRole || index > state.progress[currentRole]) return;
  currentStage = index;
  levelSolved = false;
  const role = roles[currentRole];
  const stage = role.stages[index];
  $("#hud-stage").textContent = `TASK ${stage.no} · ${role.name.toUpperCase()}`;
  $("#level-title").textContent = stage.title;
  setProgress(0, 1);
  const renderers = {
    record: renderRecordGame, compare: renderCompareGame, lineage: renderLineageGame,
    archive: renderArchiveGame, rulers: renderRulerGame, jimmu: renderJimmuGame,
    scrolls: renderScrollGame, continuity: renderContinuityGame, present: renderPresentationGame
  };
  renderers[stage.type]();
  showScreen("level-screen");
}

function levelFrame(instruction, objective, content) {
  $("#level-body").innerHTML = `
    <div class="level-intro"><p>${instruction}</p><span class="objective">${objective}</span></div>
    <div class="game-board">${content}</div>`;
}

function setProgress(done, total) {
  const percent = total ? Math.round(done / total * 100) : 0;
  $("#hud-progress-label").textContent = `${done} / ${total}`;
  $("#hud-progress-bar").style.width = `${percent}%`;
}

function completeLevel() {
  if (levelSolved) return;
  levelSolved = true;
  const role = roles[currentRole];
  const stage = role.stages[currentStage];
  state.progress[currentRole] = Math.max(state.progress[currentRole], currentStage + 1);
  state.lastRole = currentRole;
  saveState();
  $("#victory-title").textContent = stage.title;
  $("#victory-output").textContent = `Output secured: ${stage.output}.`;
  $("#victory-next").textContent = currentStage === 2 ? "View route outcome" : "Next task";
  $("#victory-modal").hidden = false;
}

function showEnding() {
  const role = roles[currentRole];
  $("#ending-date").textContent = role.ending.date;
  $("#ending-title").textContent = role.ending.title;
  $("#ending-copy").textContent = role.ending.copy;
  $("#ending-outputs").replaceChildren(...role.stages.map(stage => {
    const div = document.createElement("div");
    div.innerHTML = `<b>${stage.no}</b><br>${stage.output}`;
    return div;
  }));
  showScreen("ending-screen");
}

function setupDropGame(root, itemSelector, slotSelector, validate, onPlaced) {
  const items = [...root.querySelectorAll(itemSelector)];
  const slots = [...root.querySelectorAll(slotSelector)];
  const identify = item => item.dataset.key;
  function choose(item) {
    if (item.classList.contains("placed")) return;
    items.forEach(i => i.classList.remove("picked"));
    pickedItem = item;
    item.classList.add("picked");
    toast("Item selected. Choose its destination.");
  }
  function tryPlace(item, slot) {
    if (!item || item.classList.contains("placed")) return;
    if (!validate(item, slot)) {
      slot.classList.add("wrong");
      setTimeout(() => slot.classList.remove("wrong"), 300);
      toast("That piece does not belong there.");
      return;
    }
    item.classList.remove("picked");
    item.classList.add("placed");
    item.draggable = false;
    slot.classList.add("correct");
    slot.append(item);
    pickedItem = null;
    onPlaced(item, slot);
  }
  items.forEach(item => {
    item.draggable = true;
    item.addEventListener("dragstart", event => event.dataTransfer.setData("text/plain", identify(item)));
    item.addEventListener("click", () => choose(item));
  });
  slots.forEach(slot => {
    slot.addEventListener("dragover", event => event.preventDefault());
    slot.addEventListener("drop", event => {
      event.preventDefault();
      const item = items.find(candidate => identify(candidate) === event.dataTransfer.getData("text/plain"));
      tryPlace(item, slot);
    });
    slot.addEventListener("click", () => pickedItem && tryPlace(pickedItem, slot));
  });
}

/* 01 — record ancient traditions */
function renderRecordGame() {
  levelFrame(
    "Open each source scroll. Drag every highlighted person, relationship, and event into the correct section of the record book.",
    "6 EXTRACTS REQUIRED",
    `<div class="record-layout">
      <section><div class="scroll-bank" id="scroll-bank"></div><div class="source-text" id="source-text">Select a scroll to unroll it.</div></section>
      <aside class="record-book"><h3>Record of Ancient Matters</h3>
        <div class="record-category"><b>PEOPLE</b><div class="record-slots drop-slot" data-accept="amaterasu,ninigi,jimmu"></div></div>
        <div class="record-category"><b>RELATIONSHIPS</b><div class="record-slots drop-slot" data-accept="ancestor,descendant"></div></div>
        <div class="record-category"><b>EVENTS</b><div class="record-slots drop-slot" data-accept="descent"></div></div>
      </aside></div>`
  );
  const sources = [
    { title: "Sun Lineage", text: `The heavenly line begins with <button class="clue" data-key="amaterasu" data-type="people">Amaterasu</button>, remembered as a <button class="clue" data-key="ancestor" data-type="relationships">sacred ancestor</button>.` },
    { title: "Heavenly Descent", text: `The heavenly grandson <button class="clue" data-key="ninigi" data-type="people">Ninigi</button> undertakes the <button class="clue" data-key="descent" data-type="events">descent to earth</button>.` },
    { title: "Jimmu’s Ancestry", text: `<button class="clue" data-key="jimmu" data-type="people">Jimmu</button> is narrated as a <button class="clue" data-key="descendant" data-type="relationships">descendant of the heavenly grandson</button>.` }
  ];
  let placed = new Set();
  const bank = $("#scroll-bank");
  sources.forEach((source, index) => {
    const button = document.createElement("button");
    button.className = "source-scroll";
    button.textContent = source.title;
    button.addEventListener("click", () => {
      bank.querySelectorAll("button").forEach(b => b.classList.remove("open"));
      button.classList.add("open");
      $("#source-text").innerHTML = source.text;
      $("#source-text").querySelectorAll(".clue").forEach(clue => {
        if (placed.has(clue.dataset.key)) clue.remove();
      });
      bindClues();
    });
    bank.append(button);
  });
  function bindClues() {
    const root = $(".game-board");
    setupDropGame(root, ".clue", ".record-slots", (item, slot) => slot.dataset.accept.split(",").includes(item.dataset.key), item => {
      placed.add(item.dataset.key);
      setProgress(placed.size, 6);
      if (placed.size === 6) completeLevel();
    });
  }
}

/* 02 — compare variants */
function renderCompareGame() {
  levelFrame(
    "Move both scrolls until the shared passage aligns. Then use the ink brush for common elements and the cinnabar brush for differences.",
    "ALIGN + MARK 6 LINES",
    `<div class="compare-tools"><button class="tool-button active" data-tool="common">Ink · Common</button><button class="tool-button" data-tool="diff">Cinnabar · Difference</button></div>
    <div class="compare-grid">
      <section><label class="alignment">Scroll A position <input id="align-a" type="range" min="0" max="100" value="12"></label>
        <div class="variant-scroll"><div class="variant-content" id="variant-a">
          <button class="variant-line" data-mark="common">The heavenly grandson descends.</button>
          <button class="variant-line" data-mark="diff">His father is named Oshihomimi.</button>
          <button class="variant-line" data-mark="common">He receives a command to rule the land.</button>
        </div></div></section>
      <section><label class="alignment">Scroll B position <input id="align-b" type="range" min="0" max="100" value="88"></label>
        <div class="variant-scroll"><div class="variant-content" id="variant-b">
          <button class="variant-line" data-mark="common">The heavenly grandson descends.</button>
          <button class="variant-line" data-mark="diff">The sequence names another intermediary.</button>
          <button class="variant-line" data-mark="common">He receives a command to rule the land.</button>
        </div></div></section></div><p class="aligned-signal" id="aligned-signal">The passages are not yet aligned.</p>`
  );
  let tool = "common";
  let aligned = false;
  const marked = new Set();
  $(".compare-tools").querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
    tool = button.dataset.tool;
    $(".compare-tools").querySelectorAll("button").forEach(b => b.classList.toggle("active", b === button));
  }));
  function updateAlignment() {
    const a = +$("#align-a").value, b = +$("#align-b").value;
    $("#variant-a").style.transform = `translateY(${(a - 40) * .8}px)`;
    $("#variant-b").style.transform = `translateY(${(60 - b) * .8}px)`;
    aligned = Math.abs(a - 40) <= 4 && Math.abs(b - 60) <= 4;
    $("#aligned-signal").textContent = aligned ? "Passages aligned. Begin marking." : "The passages are not yet aligned.";
    $("#aligned-signal").style.color = aligned ? "#52684d" : "#7b3a31";
  }
  $("#align-a").addEventListener("input", updateAlignment);
  $("#align-b").addEventListener("input", updateAlignment);
  document.querySelectorAll(".variant-line").forEach((line, index) => line.addEventListener("click", () => {
    if (!aligned) return toast("Align the two passages first.");
    if (line.dataset.mark !== tool) return toast(tool === "common" ? "This line differs between versions." : "This element is shared.");
    const key = `${index}-${line.textContent}`;
    if (marked.has(key)) return;
    marked.add(key);
    line.classList.add(tool === "common" ? "mark-common" : "mark-diff");
    setProgress(marked.size, 6);
    if (marked.size === 6) completeLevel();
  }));
  updateAlignment();
}

/* 03 — lineage drawing */
function renderLineageGame() {
  levelFrame(
    "Select one figure and then the correct descendant. Build an unbroken narrated line from Amaterasu to Jimmu.",
    "4 LINKS REQUIRED",
    `<div class="lineage-board" id="lineage-board"><svg class="lineage-svg" id="lineage-svg"></svg></div>`
  );
  const nodes = [
    ["amaterasu","Amaterasu",12,24],["oshihomimi","Oshihomimi",34,67],["ninigi","Ninigi",54,25],
    ["hoori","Hoori",74,67],["jimmu","Jimmu",90,24],["susanoo","Susanoo",31,24],["jinmu-brother","Itsuse",70,24]
  ];
  const expected = new Set(["amaterasu|oshihomimi","oshihomimi|ninigi","ninigi|hoori","hoori|jimmu"]);
  const made = new Set();
  let selected = null;
  const board = $("#lineage-board"), svg = $("#lineage-svg");
  nodes.forEach(([id,label,x,y]) => {
    const button = document.createElement("button");
    button.className = "lineage-node";
    button.dataset.id = id; button.dataset.x = x; button.dataset.y = y;
    button.style.left = `${x}%`; button.style.top = `${y}%`; button.textContent = label;
    button.addEventListener("click", () => {
      if (!selected) {
        selected = button; button.classList.add("selected"); return;
      }
      if (selected === button) { button.classList.remove("selected"); selected = null; return; }
      const key = `${selected.dataset.id}|${button.dataset.id}`;
      const reverse = `${button.dataset.id}|${selected.dataset.id}`;
      if (!expected.has(key) && !expected.has(reverse)) {
        toast("That link creates a generational conflict.");
        selected.classList.remove("selected"); selected = null; return;
      }
      const canonical = expected.has(key) ? key : reverse;
      if (!made.has(canonical)) {
        made.add(canonical);
        const [from,to] = canonical.split("|").map(id => board.querySelector(`[data-id="${id}"]`));
        const line = document.createElementNS("http://www.w3.org/2000/svg","line");
        line.setAttribute("x1", from.dataset.x + "%"); line.setAttribute("y1", from.dataset.y + "%");
        line.setAttribute("x2", to.dataset.x + "%"); line.setAttribute("y2", to.dataset.y + "%");
        svg.append(line); from.classList.add("connected"); to.classList.add("connected");
      }
      selected.classList.remove("selected"); selected = null;
      setProgress(made.size, 4);
      if (made.size === 4) completeLevel();
    });
    board.append(button);
  });
}

/* 04 — lantern archive */
function renderArchiveGame() {
  levelFrame(
    "Move the lantern through the dark archive. Select four sources that can establish person, event, chronology, and historiographical form for Jimmu’s accession.",
    "4 SOURCES REQUIRED",
    `<div class="archive-board" id="archive-board"><div class="archive-shelf" id="archive-shelf"></div><div class="archive-desk" id="archive-desk"></div></div>`
  );
  const sources = [
    ["genealogy","Imperial Genealogy",true],["ancient","Ancient Traditions",true],["annals","Chinese Imperial Annals",true],["court","Court Record",true],
    ["poetry","Poetry Anthology",false],["tax","Tax Register",false],["music","Music Manual",false],["ritual","Temple Inventory",false]
  ];
  const shelf = $("#archive-shelf"), desk = $("#archive-desk"), found = new Set();
  for (let i=0;i<4;i++){const slot=document.createElement("div");slot.className="drop-slot";desk.append(slot)}
  sources.forEach(([key,label,relevant],index) => {
    const button = document.createElement("button");
    button.className="archive-scroll";button.dataset.key=key;button.style.setProperty("--r",`${(index%3-1)*5}deg`);button.textContent=label;
    button.addEventListener("click", () => {
      if (!relevant) return toast("This source does not establish the accession entry.");
      if (found.has(key)) return;
      found.add(key); button.disabled=true; button.style.visibility="hidden";
      const marker=document.createElement("div");marker.className="drag-chip";marker.textContent=label;
      desk.children[found.size-1].append(marker);desk.children[found.size-1].classList.add("correct");
      setProgress(found.size,4); if(found.size===4) completeLevel();
    });
    shelf.append(button);
  });
  const board=$("#archive-board");
  board.addEventListener("pointermove", event => {
    const rect=board.getBoundingClientRect();
    board.style.setProperty("--lx",`${event.clientX-rect.left}px`);
    board.style.setProperty("--ly",`${event.clientY-rect.top}px`);
  });
}

/* 05 — ruler marking */
function renderRulerGame() {
  levelFrame(
    "Choose a colored ruler, then mark the time, accession action, and place in each imperial-annal extract.",
    "9 STRUCTURAL ELEMENTS",
    `<div class="ruler-tools"><button class="ruler-tool active" data-kind="time">Time</button><button class="ruler-tool" data-kind="action">Accession action</button><button class="ruler-tool" data-kind="place">Place</button></div>
    <div class="annals" id="annals"></div><div class="pattern-output"><div id="pattern-time">TIME</div><div id="pattern-action">RULER’S ACTION</div><div id="pattern-place">PLACE</div></div>`
  );
  const rows = [
    ["Annals A",[["First year, first month","time"],["the ruler ascended the throne","action"],["at the southern palace","place"],["omens were reported","none"]]],
    ["Annals B",[["In spring of the new reign","time"],["he assumed imperial authority","action"],["in the ancestral hall","place"],["officials offered gifts","none"]]],
    ["Annals C",[["On the first day of the cycle","time"],["the emperor took the throne","action"],["at the capital palace","place"],["music was performed","none"]]]
  ];
  let tool="time";const marked=new Set();const annals=$("#annals");
  rows.forEach(([title,tokens],ri)=>{
    const row=document.createElement("section");row.className="annal-row";row.innerHTML=`<h4>${title}</h4><div class="token-line"></div>`;
    tokens.forEach(([text,kind],ti)=>{const b=document.createElement("button");b.className="annal-token";b.textContent=text;b.dataset.kind=kind;
      b.addEventListener("click",()=>{if(kind!==tool)return toast("The ruler color does not match this element.");const key=`${ri}-${ti}`;if(marked.has(key))return;marked.add(key);b.classList.add(`mark-${kind}`);
        const count=[...marked].filter(k=>rows[+k.split("-")[0]][1][+k.split("-")[1]][1]===kind).length;$("#pattern-"+kind).textContent=`${kind.toUpperCase()} · ${count}/3`;
        setProgress(marked.size,9);if(marked.size===9)completeLevel();});row.querySelector(".token-line").append(b)});annals.append(row);
  });
  $(".ruler-tools").querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{tool=button.dataset.kind;$(".ruler-tools").querySelectorAll("button").forEach(b=>b.classList.toggle("active",b===button))}));
}

/* 06 — sexagenary wheels + text assembly */
function renderJimmuGame() {
  levelFrame(
    "Rotate the stem and branch wheels to form 辛酉 (xin-you). Then place the date, accession action, and location into the annal page.",
    "ALIGN WHEELS + BUILD ENTRY",
    `<div class="jimmu-layout"><section class="wheels">
      <div class="wheel-control"><div class="wheel" id="stem-wheel"></div><button data-wheel="stem" data-d="-1">−</button><button data-wheel="stem" data-d="1">+</button><p>Heavenly stem</p></div>
      <div class="wheel-control"><div class="wheel" id="branch-wheel"></div><button data-wheel="branch" data-d="-1">−</button><button data-wheel="branch" data-d="1">+</button><p>Earthly branch</p></div>
    </section><section class="annal-builder">
      <div class="timeline-slots"><div class="drop-slot" data-accept="date"><b>DATE</b></div><div class="drop-slot" data-accept="action"><b>ACTION</b></div><div class="drop-slot" data-accept="place"><b>PLACE</b></div></div>
      <div class="block-bank" id="block-bank"></div></section></div>`
  );
  const stems=["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"],branches=["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
  let si=2,bi=4,wheelsReady=false,placed=0;
  const update=()=>{ $("#stem-wheel").textContent=stems[si];$("#branch-wheel").textContent=branches[bi];wheelsReady=si===7&&bi===9;if(wheelsReady)toast("辛酉 aligned. The annal page is ready.");check(); };
  document.querySelectorAll("[data-wheel]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.wheel==="stem")si=(si + +b.dataset.d + stems.length)%stems.length;else bi=(bi + +b.dataset.d + branches.length)%branches.length;update()}));
  const blocks=[["date","辛酉 year, spring, first month"],["action","The emperor ascended the throne"],["place","At Kashihara Palace"],["decoy1","An auspicious bird appeared"],["decoy2","Tribute was offered"]];
  shuffle(blocks.map(x=>x[0])).forEach(key=>{const data=blocks.find(x=>x[0]===key);const b=document.createElement("div");b.className="text-block";b.dataset.key=data[0];b.dataset.kind=data[0];b.textContent=data[1];$("#block-bank").append(b)});
  setupDropGame($(".game-board"),".text-block",".timeline-slots .drop-slot",(item,slot)=>item.dataset.kind===slot.dataset.accept,()=>{placed++;check()});
  function check(){setProgress((wheelsReady?1:0)+placed,4);if(wheelsReady&&placed===3)completeLevel()} update();
}

/* 07 — arrange scroll groups */
function renderScrollGame() {
  levelFrame(
    "Open each scroll group to reveal its range and subject. Drag all seven groups into the correct thirty-volume sequence.",
    "7 GROUPS IN ORDER",
    `<div class="scroll-rack" id="scroll-rack"></div><div class="chronicle-track" id="chronicle-track"></div>`
  );
  const groups=[
    ["g1","Volumes 1–2","Divine age and sacred ancestors"],["g2","Volume 3","Jimmu’s expedition and accession"],["g3","Volumes 4–13","Early successive emperors"],["g4","Volumes 14–21","Middle reigns and court events"],["g5","Volumes 22–27","Suiko to Tenji"],["g6","Volumes 28–29","Emperor Tenmu"],["g7","Volume 30","Empress Jitō"]
  ];
  const order=["g5","g2","g7","g3","g1","g6","g4"],rack=$("#scroll-rack"),track=$("#chronicle-track");let placed=0;
  order.forEach(key=>{const [id,label,summary]=groups.find(g=>g[0]===key);const el=document.createElement("div");el.className="scroll-group";el.dataset.key=id;el.innerHTML=`<b>${label}</b><span class="scroll-summary"> · ${summary}</span>`;el.addEventListener("click",()=>el.classList.toggle("revealed"));rack.append(el)});
  groups.forEach(([id,label])=>{const slot=document.createElement("div");slot.className="drop-slot";slot.dataset.accept=id;slot.textContent=label;track.append(slot)});
  setupDropGame($(".game-board"),".scroll-group",".chronicle-track .drop-slot",(item,slot)=>item.dataset.key===slot.dataset.accept,()=>{placed++;setProgress(placed,7);if(placed===7)completeLevel()});
}

/* 08 — continuity puzzle */
function renderContinuityGame() {
  levelFrame(
    "Inspect the political function of each piece. Rotate any inverted piece, then assemble the long scroll from divine ancestry to the Tenmu–Jitō court.",
    "4 PIECES · CORRECT ORDER",
    `<div class="continuity-key"><span><i class="key-dot myth"></i>Mythic narrative</span><span><i class="key-dot legend"></i>Legendary chronology</span><span><i class="key-dot record"></i>Richer historical record</span></div>
    <div class="piece-bank" id="piece-bank"></div><div class="continuity-track" id="continuity-track"></div>`
  );
  const pieces=[
    ["divine","Divine Age","Heavenly descent · sacred origin","myth"],["jimmu","Jimmu","Kashihara accession · founding point","legend"],["reigns","Successive Reigns","Continuous imperial annals","record"],["tenmu","Tenmu–Jitō","Line extended to the compilers’ court","record"]
  ];
  const order=["reigns","divine","tenmu","jimmu"],bank=$("#piece-bank"),track=$("#continuity-track");let placed=0;
  order.forEach((key,index)=>{const [id,title,copy,kind]=pieces.find(p=>p[0]===key);const el=document.createElement("div");el.className=`long-piece ${index%2?"flipped":""}`;el.dataset.key=id;el.innerHTML=`<b>${title}</b><br><small>${copy}</small><i class="key-dot ${kind}"></i>`;el.addEventListener("click",()=>{if(!el.classList.contains("placed")&&el.classList.contains("flipped")){el.classList.remove("flipped");toast("Piece rotated upright. Choose its place in the long scroll.")}});bank.append(el)});
  pieces.forEach(([id,title])=>{const slot=document.createElement("div");slot.className="drop-slot";slot.dataset.accept=id;slot.textContent=title;track.append(slot)});
  setupDropGame($(".game-board"),".long-piece",".continuity-track .drop-slot",(item,slot)=>item.dataset.key===slot.dataset.accept&&!item.classList.contains("flipped"),()=>{placed++;setProgress(placed,4);if(placed===4)completeLevel()});
}

/* 09 — assemble, trace, stamp, deliver */
function renderPresentationGame() {
  levelFrame(
    "Pack thirty textual volumes and one genealogy. Trace the presentation record, apply the seal, and deliver the chest into the palace.",
    "4-STEP COURT SUBMISSION",
    `<div class="submission-layout">
      <div class="submission-inventory" id="submission-inventory"></div>
      <div class="book-chest" id="book-chest">
        <div class="drop-slot" data-accept="v1">TEXT · 1–10</div><div class="drop-slot" data-accept="v2">TEXT · 11–20</div>
        <div class="drop-slot" data-accept="v3">TEXT · 21–30</div><div class="drop-slot" data-accept="genealogy">GENEALOGY · 1</div>
      </div>
      <div class="presentation-steps">
        <div class="trace-wrap"><b>Trace the presentation record</b><canvas id="trace-canvas" width="480" height="90"></canvas></div>
        <div><div class="seal-piece" id="seal-piece" data-key="seal" draggable="true">奏</div><div class="seal-target" id="seal-target" data-accept="seal">SEAL HERE</div></div>
        <div class="palace-target" id="palace-target" data-accept="chest">DELIVER CHEST TO THE PALACE</div>
      </div></div>`
  );
  const items=[["v1","Textual volumes 1–10"],["v2","Textual volumes 11–20"],["v3","Textual volumes 21–30"],["genealogy","Genealogy · one volume"]];
  items.forEach(([key,label])=>{const el=document.createElement("div");el.className="submission-item";el.dataset.key=key;el.textContent=label;$("#submission-inventory").append(el)});
  let packed=0,traced=false,sealed=false,delivered=false;
  setupDropGame($(".game-board"),".submission-item","#book-chest .drop-slot",(item,slot)=>item.dataset.key===slot.dataset.accept,()=>{packed++;check()});
  const canvas=$("#trace-canvas"),ctx=canvas.getContext("2d"),cells=new Set();
  ctx.fillStyle="#c5ad86";ctx.font="22px serif";ctx.fillText("The chronicle is complete and presented to the court.",18,52);
  ctx.strokeStyle="#6d332a";ctx.lineWidth=4;ctx.lineCap="round";let drawing=false,last=null;
  canvas.addEventListener("pointerdown",e=>{if(packed<4)return toast("Pack the scroll chest first.");drawing=true;last=point(e);canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!drawing)return;const p=point(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();last=p;cells.add(`${Math.floor(p.x/18)}-${Math.floor(p.y/18)}`);if(cells.size>22&&!traced){traced=true;toast("Presentation record traced.");check()}});
  canvas.addEventListener("pointerup",()=>drawing=false);canvas.addEventListener("pointercancel",()=>drawing=false);
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
  setupDropGame($(".game-board"),"#seal-piece","#seal-target",(item,slot)=>item.dataset.key===slot.dataset.accept&&traced,()=>{sealed=true;toast("Seal applied. The chest can now be delivered.");const chest=$("#book-chest");chest.dataset.key="chest";chest.draggable=true;bindChest();check()});
  function bindChest(){const chest=$("#book-chest"),target=$("#palace-target");chest.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain","chest"));target.addEventListener("dragover",e=>e.preventDefault());target.addEventListener("drop",e=>{e.preventDefault();if(e.dataTransfer.getData("text/plain")==="chest"&&sealed){delivered=true;target.textContent="CHEST RECEIVED AT COURT";target.classList.add("correct");check()}});chest.addEventListener("click",()=>{pickedItem=chest;toast("Chest selected. Choose the palace gate.");});target.addEventListener("click",()=>{if(pickedItem===chest&&sealed){delivered=true;target.textContent="CHEST RECEIVED AT COURT";target.classList.add("correct");pickedItem=null;check()}})}
  function check(){const done=(packed===4?1:0)+(traced?1:0)+(sealed?1:0)+(delivered?1:0);setProgress(done,4);if(done===4)completeLevel()}
}

/* navigation */
$("#new-game").addEventListener("click", () => { $("#role-dossier").hidden = true; renderRoles(); showScreen("role-screen"); });
$("#continue-game").addEventListener("click", () => { if (state.lastRole) { currentRole=state.lastRole; renderRoute(currentRole); showScreen("route-screen"); } });
$("#open-sources").addEventListener("click", () => $("#sources-dialog").showModal());
document.querySelectorAll('[data-action="home"]').forEach(button => button.addEventListener("click", () => showScreen("title-screen")));
$("#close-dossier").addEventListener("click", () => $("#role-dossier").hidden = true);
$("#start-route").addEventListener("click", () => dossierRole && startRoute(dossierRole, true));
$("#change-role").addEventListener("click", () => { renderRoles(); $("#role-dossier").hidden=true; showScreen("role-screen"); });
$("#exit-level").addEventListener("click", () => { renderRoute(); showScreen("route-screen"); });
$("#victory-map").addEventListener("click", () => { renderRoute(); showScreen("route-screen"); });
$("#victory-next").addEventListener("click", () => {
  $("#victory-modal").hidden=true;
  if(currentStage<2) launchStage(currentStage+1); else showEnding();
});
$("#ending-menu").addEventListener("click", () => showScreen("title-screen"));
document.addEventListener("keydown", event => {
  if(event.key==="Escape" && $("#level-screen").classList.contains("active")) { renderRoute(); showScreen("route-screen"); }
});

updateContinue();
renderRoles();
window.__NSGame = {
  showLevel(role,index){currentRole=role;state.progress[role]=Math.max(state.progress[role],index);launchStage(index)},
  complete: completeLevel,
  reset(){localStorage.removeItem(SAVE_KEY);state=loadState();updateContinue();showScreen("title-screen")}
};
