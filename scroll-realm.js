(function (root) {
  "use strict";
  const stages = [
    { name: "Divine ancestors", jp: "神代皇祖", block: "神代皇祖成篇", theme: "Sacred ancestry and imperial legitimacy.", note: "神代皇祖之基已定", review: "The sacred ancestral foundation is established.", fragments: [
      ["創生大八洲", "Creation of the islands", "The Divine-Age narrative recounts Izanagi and Izanami bringing forth the islands of Ōyashima.", "MYTHIC NARRATIVE"],
      ["禊祓生三貴子", "Purification and the three deities", "A variant account links Izanagi’s purification to Amaterasu, Tsukuyomi and Susanoo. The chronicle preserves differing birth accounts.", "DIVINE-AGE VARIANT"],
      ["天照治高天原", "Amaterasu in the heavenly realm", "Amaterasu’s heavenly authority supplies a sacred origin for the imperial ancestry narrated by the text.", "MYTHIC NARRATIVE"],
      ["天孫降臨", "The heavenly grandson descends", "Ninigi’s descent connects the heavenly ancestors with the earthly imperial line.", "MYTHIC NARRATIVE"]
    ] },
    { name: "Jimmu’s founding reign", jp: "神武開國", block: "神武開國成篇", theme: "A founding accession at Kashihara.", note: "神武開國之篇已成", review: "The founding accession has its place in the narrative.", fragments: [
      ["八咫烏引路", "Yatagarasu guides the way", "In Jimmu’s legendary eastern expedition, the heavenly crow guides his advance.", "LEGENDARY NARRATIVE"],
      ["平定大和", "The conquest of Yamato", "The chronicle narrates Jimmu overcoming resistance in Yamato before establishing his rule.", "LEGENDARY NARRATIVE"],
      ["橿原宮即位", "Accession at Kashihara", "Jimmu’s accession at Kashihara provides a founding point in the chronicle’s constructed imperial chronology.", "LEGENDARY CHRONOLOGY"]
    ] },
    { name: "Successive reigns", jp: "歷代承繼", block: "歷代世系成篇", theme: "Succession and exchange through time.", note: "歷代世系連綴成篇", review: "Successive reigns form a continuous imperial account.", fragments: [
      ["世系綿延", "The line of succession", "Accounts of successive rulers link the founding reign with later courts in one imperial sequence.", "IMPERIAL CHRONOLOGY"],
      ["通交大陸", "Connections with the continent", "Accounts of diplomacy, learning and imported institutions place the court within a wider world.", "COURT AND EXCHANGE"],
      ["大化改新", "The Taika reforms", "The chronicle presents reform proclamations under the Taika era as part of the development of central government.", "REFORMS AS NARRATED"]
    ] },
    { name: "Tenmu’s institutions", jp: "天武建制", block: "天武立制成篇", theme: "Victory, institutions and history.", note: "天武立制之綱已明", review: "The institutional framework of Tenmu’s court is assembled.", fragments: [
      ["壬申定鼎", "Victory in the Jinshin War", "The victory of Prince Ōama, the future Emperor Tenmu, in the 672 Jinshin War establishes a new political centre.", "672 · JINSHIN WAR"],
      ["詔令修史", "An order to record history", "In 681, Tenmu orders imperial genealogies and ancient matters to be recorded, an antecedent of the later chronicle.", "681 · RECORDING ORDER"],
      ["釐定朝儀", "Ordering the court", "Ranks, status and court institutions are reorganized under Tenmu as part of the consolidation of royal authority.", "TENMU’S COURT"]
    ] },
    { name: "Jitō and the written chronicle", jp: "持統成文", block: "持統律令治成篇", theme: "Jitō ends the narrative; 720 completes the text.", note: "持統紀終 三十卷成", review: "The narrative ends with Jitō; the finished chronicle belongs to 720.", fragments: [
      ["頒行律令", "The Asuka Kiyomihara code", "Jitō promulgates the Asuka Kiyomihara administrative code in 689. The later Taihō code dates to 701, after her reign.", "689 · ADMINISTRATIVE CODE"],
      ["班田完備", "Registers and land allotment", "Household registration and land-allotment administration develop under Jitō. This is institutional development, not a claim of perfect implementation.", "JITŌ’S ADMINISTRATION"],
      ["國史終稿", "The completed national chronicle", "The narrated reigns end with Jitō. Prince Toneri’s compiled chronicle is completed and presented in 720 under Empress Genshō, not during Jitō’s reign.", "720 · COMPILERS’ EPILOGUE"]
    ] }
  ];
  function create(options) {
    options = options || {};
    const cols = options.cols || 20, rows = options.rows || 12, random = options.random || Math.random;
    const saved = options.saved || {};
    let level = Math.max(0, Math.min(4, Number(saved.level) || 0));
    let completed = Math.max(0, Math.min(level, Number(saved.completed) || 0));
    const found = new Set((Array.isArray(saved.found) ? saved.found : []).filter(function (id) { return Number.isInteger(id) && id >= 0 && id < stages[level].fragments.length; }));
    let player = { x: Math.floor(cols / 2), y: Math.floor(rows / 2) }, direction = { x: 1, y: 0 }, trail = [], fragments = [], merging = false, won = false;
    function spawn() {
      fragments = [];
      stages[level].fragments.forEach(function (_, id) {
        if (found.has(id)) return;
        const free = [];
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          if ((x !== player.x || y !== player.y) && !fragments.some(function (f) { return f.x === x && f.y === y; }) && !trail.some(function (p) { return p.x === x && p.y === y; })) free.push({ x: x, y: y });
        }
        const p = free[Math.min(free.length - 1, Math.floor(random() * free.length))];
        fragments.push({ id: id, x: p.x, y: p.y });
      });
    }
    function snapshot() { return { cols: cols, rows: rows, level: level, completed: completed, found: Array.from(found), player: { x: player.x, y: player.y }, direction: { x: direction.x, y: direction.y }, trail: trail.map(function (p) { return { x: p.x, y: p.y }; }), fragments: fragments.map(function (f) { return { id: f.id, x: f.x, y: f.y }; }), merging: merging, won: won }; }
    function turn(x, y) { if (Math.abs(x) + Math.abs(y) === 1) direction = { x: x, y: y }; }
    function move() {
      if (merging || won) return null;
      trail.unshift({ x: player.x, y: player.y });
      trail = trail.slice(0, Math.min(7, completed + found.size + 1));
      player = { x: (player.x + direction.x + cols) % cols, y: (player.y + direction.y + rows) % rows };
      const index = fragments.findIndex(function (f) { return f.x === player.x && f.y === player.y; });
      if (index < 0) return null;
      const fragment = fragments.splice(index, 1)[0];
      found.add(fragment.id);
      const event = { level: level, id: fragment.id, merged: found.size === stages[level].fragments.length };
      if (event.merged) { merging = true; completed = level + 1; }
      return event;
    }
    function advance() {
      if (!merging) return false;
      if (level === stages.length - 1) { won = true; merging = false; return true; }
      level++; found.clear(); merging = false; trail = []; spawn(); return true;
    }
    function serialize() { return { level: level, completed: completed, found: Array.from(found) }; }
    // A checkpoint during the merge animation resumes after that completed stage.
    if (found.size === stages[level].fragments.length) { merging = true; completed = level + 1; advance(); }
    if (!won && !fragments.length) spawn();
    return { snapshot: snapshot, turn: turn, move: move, advance: advance, serialize: serialize };
  }
  const api = { stages: stages, create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NSScrollRealm = api;
}(typeof window !== "undefined" ? window : this));
