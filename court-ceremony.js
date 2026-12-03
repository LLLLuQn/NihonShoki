(function (root) {
  "use strict";
  const memorial = {
    en: "I, Prince Toneri, have compiled the national history by imperial command, completing thirty volumes of annals and one volume of genealogy. From the age of the gods down to our own age, the imperial line has continued in one succession. I respectfully present this work.",
    zh: "臣舍人亲王，奉敕纂修国史，勒成纪三十卷、系图一卷。自神代至于今世，皇统一脉相承，谨以奏上。"
  };
  const decree = {
    en: "We have examined the national history presented to us, recounting the generations of an unbroken imperial line. Let it be preserved in the archive, and let the compilers receive commendation.",
    zh: "览所上国史，叙皇统世代不绝。付藏书阁永久收藏，修史诸臣各加褒赏。"
  };
  const source = "先是，一品舍人親王奉勅修日本紀。至是功成奏上。紀卅卷、系圖一卷。";
  const order = ["approach", "gate", "memorial", "chest", "scroll", "decree", "receive", "archive", "finish", "complete"];
  function createSequence() {
    let index = 0;
    return {
      get phase() { return order[index]; },
      advance: function (action) {
        if (action !== order[index] || index === order.length - 1) return false;
        index += 1;
        return true;
      }
    };
  }
  function render(options) {
    options.frame("As Prince Toneri, enter the hall, present the history, receive the decree, and preserve the books.", "", `
      <section class="court-ceremony" id="court-ceremony" data-phase="approach" data-artwork-ready="false" aria-label="First-person imperial presentation ceremony">
        <div class="court-world" id="court-world">
          <div class="court-hall" role="img" aria-label="The imperial audience hall at Heijō Palace; the seated sovereign’s lower robes are visible beneath the imperial curtain"></div><div class="court-exterior" role="img" aria-label="The palace forecourt, with two rows of faceless guards standing at attention beside the clear central path"></div>
          <div class="court-gates" aria-hidden="true"><div class="court-door left"></div><div class="court-door right"></div><div class="court-lintel"></div></div>
          <button class="court-person gate-attendant" id="court-gate-attendant" aria-label="Ask the gate attendant to announce Prince Toneri" disabled><img src="assets/court-attendant-v1.webp" alt="Faceless court attendant in a teal robe"><span class="court-person-label">Gate attendant · 殿门侍臣</span></button>
          <button class="court-book-chest carried" id="court-book-chest" aria-label="Ask the attendant to place and open the book chest" disabled><span class="chest-lid"></span><span class="chest-rolls" aria-hidden="true">${Array.from({length:30}, function () { return '<i></i>'; }).join("")}</span><span class="chest-genealogy" aria-hidden="true"></span><span class="chest-front"><i></i></span><span class="chest-caption">Thirty volumes · One genealogy</span></button>
          <button class="court-person curtain-attendant" id="court-curtain-attendant" aria-label="Receive the decree from the imperial curtain attendant" hidden><img src="assets/court-attendant-v1.webp" alt="Faceless imperial curtain attendant"><span class="court-decree-roll" aria-hidden="true"></span><span class="court-person-label">Imperial attendant · 御帘内侍</span></button>
          <button class="court-archive-entry" id="court-archive-entry" aria-label="Follow the attendant into the archive" hidden><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M9 16 L26 5 Q29 3 29 7 L29 29 Q29 33 26 31 L9 20 Q6 18 9 16 Z"/></svg><span>Enter archive</span><small>藏书阁</small></button>
        </div>
        <button class="court-approach game-button" id="court-approach" type="button" disabled>Preparing the hall…<span>向殿门前行</span></button><div class="court-phase-caption" aria-live="polite"><span id="court-phase-number">I · ANNOUNCEMENT</span><h3 id="court-phase-title">The palace approach</h3><p id="court-next-action">Walk between the guards to the hall entrance.</p></div>
        <button class="court-first-person" id="court-first-person" aria-label="Prince Toneri: bow and present the memorial" disabled><img src="assets/court-first-person-v1.webp" alt="Your hands holding a ceremonial tablet"><span>Prince Toneri · 舍人亲王</span></button>
        <div class="court-subtitles" id="court-subtitles" role="status" aria-live="polite"><p id="court-subtitle-en">The completed chronicle is ready. I approach the audience hall.</p><p id="court-subtitle-zh" lang="zh">国史已成，循列卫之间趋近殿门。</p></div>
        <section class="court-document" id="court-document" role="dialog" aria-modal="true" aria-labelledby="court-document-title" hidden>
          <div class="court-document-scroll"><i class="court-document-roller left" aria-hidden="true"></i><div class="court-document-paper"><p class="court-fiction-label" id="court-document-label"></p><h3 id="court-document-title"></h3><p class="court-document-en" id="court-document-en"></p><p class="court-document-zh" id="court-document-zh" lang="zh"></p><div class="court-signature">舍人親王 <span id="court-seal-imprint" hidden>監修之印</span></div><div class="court-document-actions"><button class="court-red-seal" id="court-optional-seal" aria-label="Impress Prince Toneri’s supervisory seal (optional)">監修<span>Seal · optional</span></button><button class="game-button" id="court-document-next">Continue</button></div></div><i class="court-document-roller right" aria-hidden="true"></i></div>
        </section>
        <section class="court-continuous-scroll" id="court-continuous-scroll" aria-label="The continuous imperial scroll assembled in Task 7" hidden><div class="court-scroll-paper"><p class="court-scroll-heading">皇統連續長卷 <small>The chronicle you assembled</small></p><div id="court-scroll-panels"></div><p class="court-scroll-inventory">紀三十卷 · 系圖一卷 <span>Thirty volumes of annals · One genealogy</span></p><button class="game-button" id="court-scroll-next">Await the imperial decree</button></div><i class="court-scroll-roller left"></i><i class="court-scroll-roller right"></i></section>
        <div class="court-archive-scene" id="court-archive-scene" hidden><div class="court-archive-background"></div><div class="court-archive-shelf" aria-hidden="true"></div><div class="court-archive-plaque" id="court-archive-plaque" hidden><strong>《日本書紀》</strong><span>養老四年五月 上</span><small>Presented in the fifth month, Yōrō 4 · 720</small></div></div>
        <section class="court-final-record" id="court-final-record" aria-labelledby="court-record-heading" hidden><p class="eyebrow">THE CEREMONY IS COMPLETE · 720</p><h2 id="court-record-heading">國史奏上</h2><p class="court-record-date">《續日本紀》卷第八 · 養老四年五月癸酉</p><blockquote lang="zh">${source}</blockquote><p class="court-record-translation">Previously, Prince Toneri of the first rank had been commanded to compile the Nihongi. The work was now complete and was presented: thirty volumes of annals and one volume of genealogy.</p><p class="court-final-message">The imperial narrative is complete. The chronicle rests in the archive.</p><p lang="zh">皇统已定，国史藏于藏书阁，编纂大功告成。</p><small>The presentation and volume count are recorded in the source. The dialogue, seal and archive ceremony are dramatized.</small><div><button class="game-button" id="court-view-outcome">View the completed chronicle</button><button class="game-button secondary" id="court-return-map">Task map</button></div></section>
      </section>`);
    const $ = function (selector) { return document.querySelector(selector); };
    const scene = $("#court-ceremony"), sequence = createSequence();
    const timers = new Map();
    let busy = false, documentAction = null, sealed = false;
    const signal = options.controller.signal;
    function wait(ms) {
      return new Promise(function (resolve) { const id = setTimeout(function () { timers.delete(id); resolve(!signal.aborted); }, ms); timers.set(id, resolve); });
    }
    signal.addEventListener("abort", function () { timers.forEach(function (resolve, id) { clearTimeout(id); resolve(false); }); timers.clear(); }, {once:true});
    const courtArtwork=['court-audience-v2.webp','court-forecourt-v1.webp','court-forecourt-open-v1.webp','court-attendant-v1.webp','court-first-person-v1.webp'];
    Promise.all(courtArtwork.map(function(name){const image=new Image();image.src='assets/'+name;return image.decode();})).then(function(){
      if(signal.aborted)return;scene.dataset.artworkReady='true';$('#court-approach').disabled=false;$('#court-approach').innerHTML='Walk to the hall<span>向殿门前行</span>';
    }).catch(function(){if(!signal.aborted){$('#court-approach').textContent='Reopen this task to load the hall.';}});
    function on(id, fn) { $(id).addEventListener("click", fn, {signal:signal}); }
    function subtitle(en, zh) { $("#court-subtitle-en").textContent = en; $("#court-subtitle-zh").textContent = zh; }
    function caption(number, title, action) { $("#court-phase-number").textContent = number; $("#court-phase-title").textContent = title; $("#court-next-action").textContent = action; }
    function advance(action) { if (signal.aborted || busy || !sequence.advance(action)) return false; scene.dataset.phase = sequence.phase; return true; }
    function showDocument(kind, title, text, action, nextLabel) {
      $("#court-document-title").textContent = title;
      $("#court-document-label").textContent = kind === "memorial" ? "DRAMATIZED MEMORIAL · 奏文拟文" : "DRAMATIZED DECREE · 敕文拟文";
      $("#court-document-en").textContent = text.en;
      $("#court-document-zh").textContent = text.zh;
      $("#court-document-next").textContent = nextLabel;
      $("#court-optional-seal").hidden = kind !== "memorial";
      $(".court-signature").hidden = kind !== "memorial";
      documentAction = action;
      $("#court-document").dataset.kind=kind;
      root.NSAudio?.play("scroll");
      $("#court-document").hidden = false;
      $("#court-document-next").focus({preventScroll:true});
    }
    const stages = root.NSScrollRealm.stages;
    $("#court-scroll-panels").innerHTML = stages.map(function (stage) { return '<article><b>' + stage.jp + '</b><h4>' + stage.name + '</h4><p>' + stage.theme + '</p><span>' + stage.block + '</span></article>'; }).join("");
    on("#court-approach",async function(){
      if(!advance("approach"))return;
      busy=true;$("#court-approach").disabled=true;$("#court-approach").hidden=true;
      scene.classList.add("approaching-gate");
      caption("I · ANNOUNCEMENT","Approaching the hall","The palace guards stand in two silent ranks.");
      subtitle("I walk toward the hall, carrying the ceremonial tablet.","执笏前行，趋近殿门。");
      if(!await wait(2900))return;
      scene.classList.add("near-gate");scene.classList.remove("approaching-gate");
      $("#court-gate-attendant").disabled=false;
      caption("I · ANNOUNCEMENT","Awaiting admission","Speak to the attendant on the landing before the doors.");
      subtitle("I stop before the doors and await the attendant’s announcement.","止步殿前，候侍臣入内通传。");
      busy=false;
    });
    on("#court-gate-attendant", async function () {
      if (!advance("gate")) return;
      busy = true;
      $("#court-gate-attendant").disabled = true;
      scene.classList.add("reporting");
      subtitle("Prince Toneri has completed the history by imperial command. Enter and present it.", "舍人亲王奉敕修史，功成，请入奏。");
      caption("I · ANNOUNCEMENT", "The summons", "The attendant announces your arrival.");
      if (!await wait(1000)) return;
      scene.classList.add("gates-open");
      if (!await wait(1800)) return;
      scene.classList.remove("reporting");
      scene.classList.add("entering");
      caption("II · PRESENTATION", "Into the audience hall", "You carry the tablet; the attendant carries the books.");
      if (!await wait(2400)) return;
      busy = false;
      scene.classList.add("inside-hall");
      $("#court-first-person").disabled = false;
      caption("II · PRESENTATION", "Before the sovereign", "Select your ceremonial tablet to kneel and speak.");
      subtitle("I stand before the sovereign. It is time to offer the completed work.", "已至御前，当行拜礼，谨陈奏文。");
      options.progress(1,4);
    });
    on("#court-first-person", async function () {
      if (!advance("memorial")) return;
      busy = true;
      $("#court-first-person").disabled = true;
      scene.classList.add("bowing");
      subtitle("I respectfully bow and present the national history.", "臣舍人亲王，谨以国史奏上。");
      if (!await wait(1800)) return;
      scene.classList.remove("bowing");
      showDocument("memorial", "The presentation memorial · 奏文", memorial, function () {
        $("#court-book-chest").disabled = false;
        caption("II · PRESENTATION", "The completed volumes", "Select the book chest held by the attendant.");
        subtitle("Thirty volumes of annals and one genealogy, ready to be laid before the court.", "纪三十卷、系图一卷，谨奉殿前。");
      }, "Present the book chest");
      busy = false;
    });
    on("#court-optional-seal", function () {
      if (sealed) return;
      sealed = true;
      $("#court-seal-imprint").hidden = false;
      $("#court-optional-seal").disabled = true;
      subtitle("The supervisory seal rests beneath my memorial.", "监修朱印已落于奏状款下。");
    });
    on("#court-document-next", function () {
      if (busy || !documentAction) return;
      $("#court-document").hidden = true;
      const fn = documentAction; documentAction = null; fn();
    });
    on("#court-book-chest", async function () {
      if (!advance("chest")) return;
      busy = true;
      $("#court-book-chest").disabled = true;
      scene.classList.add("offering-chest");
      caption("II · PRESENTATION", "Opening the book chest", "The attendant lays the completed work on the table.");
      if (!await wait(1800)) return;
      scene.classList.add("chest-on-table");
      if (!await wait(900)) return;
      scene.classList.add("chest-is-open");
      subtitle("The five compiled stages unfold as one continuous imperial narrative.", "五阶段成篇相连，皇统连续长卷于殿前铺展。");
      if (!await wait(1200)) return;
      $("#court-continuous-scroll").hidden = false;
      options.progress(2,4);
      busy = false;
      $("#court-scroll-next").focus({preventScroll:true});
    });
    on("#court-scroll-next", function () {
      if (!advance("scroll")) return;
      $("#court-continuous-scroll").hidden = true;
      $("#court-curtain-attendant").hidden = false;
      caption("III · IMPERIAL RESPONSE", "At the imperial curtain", "Select the imperial attendant to receive the decree.");
      subtitle("An attendant emerges from the imperial curtain, bearing the response.", "御帘内侍奉敕而下。");
    });
    on("#court-curtain-attendant", async function () {
      if (!advance("decree")) return;
      busy = true;
      $("#court-curtain-attendant").disabled = true;
      scene.classList.add("decree-approaches");
      if (!await wait(1900)) return;
      showDocument("decree", "The imperial response · 敕旨", decree, async function () {
        if (!advance("receive")) return;
        busy = true;
        scene.classList.add("bowing");
        subtitle("I bow once more and respectfully receive the decree.", "亲王再拜，叩首受敕。");
        if (!await wait(1800)) return;
        scene.classList.remove("bowing");
        scene.classList.add("decree-received");
        $("#court-archive-entry").hidden = false;
        options.progress(3,4);
        caption("IV · PRESERVATION", "To the archive", "Follow the attendant through the archive entrance.");
        busy = false;
      }, "Bow and receive the decree");
      busy = false;
    });
    on("#court-archive-entry", async function () {
      if (!advance("archive")) return;
      busy = true;
      $("#court-archive-entry").disabled = true;
      scene.classList.add("to-archive");
      caption("IV · PRESERVATION", "The chronicle finds its place", "The attendant carries the book chest into the archive.");
      subtitle("The completed chronicle is carried to the archive for safekeeping.", "侍臣捧匣入阁，将国史安奉书架正中。");
      if (!await wait(2100)) return;
      $("#court-archive-scene").hidden = false;
      scene.classList.add("in-archive");
      if (!await wait(2000)) return;
      scene.classList.add("shelved");
      $("#court-archive-plaque").hidden = false;
      if (!await wait(2400)) return;
      busy = false;
      if (!advance("finish")) return;
      options.progress(4,4);
      options.complete();
      $("#court-final-record").hidden = false;
      $("#court-view-outcome").focus({preventScroll:true});
    });
    on("#court-view-outcome", options.outcome);
    on("#court-return-map", options.route);
    options.progress(0,4);
  }
  const api = {render:render, createSequence:createSequence, source:source};
  if (typeof module === "object" && module.exports) module.exports = api;
  root.NSCourtCeremony = api;
})(typeof window !== "undefined" ? window : globalThis);
