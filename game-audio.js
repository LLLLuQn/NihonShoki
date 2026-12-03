/* Reference-recorded paper foley, original ambient score and restrained action cues. */
(function(root){
  'use strict';
  const KEY='nihon-shoki-sound';let enabled=true;
  try{enabled=localStorage.getItem(KEY)!=='off';}catch{}
  let context=null,master=null,voices=new Set(),last=new Map();
  const music=document.createElement('audio');
  music.id='site-background-music';music.src='assets/audio/chronicle-ambient.ogg';
  music.loop=true;music.preload='auto';music.volume=.30;music.hidden=true;music.dataset.state='waiting';
  music.setAttribute('aria-hidden','true');document.body.append(music);
  let unlocked=false,openingActive=!!document.getElementById('opening-cinematic')&&!document.getElementById('opening-cinematic').hidden;
  let musicFade=null,duckTimer=null,ducked=false,paperBuffers=null,decodePromise=null,pendingPaper=null,lastPaper=-1000;
  const paperVoices=new Set();
  const sampleData=Promise.all(['page-turn-soft.wav','paper-touch-soft.wav'].map(name=>
    fetch('assets/audio/'+name).then(r=>{if(!r.ok)throw new Error('Paper recording unavailable');return r.arrayBuffer();})
  )).catch(()=>null);
  function updateMusic(){
    const shouldPlay=enabled&&unlocked&&!openingActive&&!document.hidden;
    if(!shouldPlay){clearInterval(musicFade);musicFade=null;music.pause();music.dataset.state='paused';return;}
    if(!music.paused)return;
    music.volume=0;music.muted=false;
    music.play().then(()=>{
      if(!enabled||openingActive||document.hidden){music.pause();return;}
      music.dataset.state='playing';clearInterval(musicFade);
      musicFade=setInterval(()=>{
        const target=ducked?.10:.30;
        music.volume=Math.min(target,music.volume+.012);
        if(music.volume>=target){clearInterval(musicFade);musicFade=null;}
      },55);
    }).catch(()=>{music.dataset.state='waiting-for-gesture';});
  }
  function duckMusic(duration=800){
    if(!music.paused){ducked=true;music.volume=Math.min(music.volume,.10);clearTimeout(duckTimer);duckTimer=setTimeout(()=>{ducked=false;if(!music.paused)music.volume=.30;},duration);}
  }
  function ensureSamples(){
    if(!decodePromise)decodePromise=sampleData.then(data=>data&&Promise.all(data.map(bytes=>context.decodeAudioData(bytes.slice(0))))).then(buffers=>{
      paperBuffers=buffers;music.dataset.paperState=buffers?'ready':'unavailable';return buffers;
    }).catch(()=>{music.dataset.paperState='unavailable';return null;});
    return decodePromise;
  }
  function playSample(kind){
    if(!paperBuffers||!enabled||document.hidden)return;
    const t=context.currentTime+.005,short=kind==='ink';
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=paperBuffers[short?1:0];source.playbackRate.value=kind==='scroll'?.84:short?1.06:1;
    gain.gain.setValueAtTime(short?.45:kind==='scroll'?.75:.85,t);
    source.connect(gain);gain.connect(master);
    if(paperVoices.size>=2){const old=paperVoices.values().next().value;old.gain.gain.setTargetAtTime(0,t,.015);try{old.source.stop(t+.05);}catch{}paperVoices.delete(old);}
    const record={source,gain};paperVoices.add(record);voices.add(source);
    source.onended=()=>{voices.delete(source);paperVoices.delete(record);source.disconnect();gain.disconnect();};
    source.start(t);duckMusic(short?350:1000);
  }
  function paper(kind){
    const now=performance.now();if(now-lastPaper<220)return;lastPaper=now;
    if(paperBuffers)return playSample(kind);
    const request={kind,at:now};pendingPaper=request;
    ensureSamples().then(()=>{if(pendingPaper===request){pendingPaper=null;if(performance.now()-request.at<650)playSample(kind);}});
  }
  function setOpening(active){openingActive=!!active;updateMusic();}

  function init(){
    if(!context){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return false;context=new AC();master=context.createGain();master.gain.value=enabled?.48:0;master.connect(context.destination);}
    if(context.state==='suspended')context.resume().catch(()=>{});
    unlocked=true;ensureSamples();updateMusic();return true;
  }
  function noise(t,duration,volume,filterType,frequency){
    const n=Math.ceil(context.sampleRate*duration),buffer=context.createBuffer(1,n,context.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<n;i++){const p=i/n;data[i]=(Math.random()*2-1)*Math.sin(Math.PI*p)**.7*(.65+.35*Math.sin(p*75));}
    const source=context.createBufferSource();source.buffer=buffer;
    const filter=context.createBiquadFilter();filter.type=filterType;filter.frequency.value=frequency;filter.Q.value=.7;
    const gain=context.createGain();gain.gain.value=volume;source.connect(filter);filter.connect(gain);gain.connect(master);
    voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();filter.disconnect();gain.disconnect();};source.start(t);source.stop(t+duration);
  }
  function note(t,f,duration,volume,type='sine'){
    const o=context.createOscillator(),g=context.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(master);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+duration);
  }
  function play(kind='button'){
    if(!enabled||document.hidden||!init())return;
    const now=performance.now();if(now-(last.get(kind)||-1000)<(kind==='ink'?180:85))return;last.set(kind,now);
    const t=context.currentTime+.005;
    if(['paper','scroll','ink'].includes(kind)){paper(kind);return;}
    else if(kind==='dip'){note(t,710,.1,.09);note(t+.045,430,.17,.06);noise(t,.12,.08,'lowpass',1700);}
    else if(kind==='wheel'||kind==='wood'){note(t,210,.09,.17,'triangle');noise(t,.08,.16,'lowpass',900);}
    else if(kind==='stamp'){noise(t,.12,.34,'lowpass',700);note(t,115,.15,.14,'triangle');}
    else if(kind==='step'){noise(t,.16,.2,'lowpass',700);noise(t+.2,.13,.15,'lowpass',900);}
    else if(kind==='collect'){[880,1174.66,1760].forEach((f,i)=>note(t+i*.047,f,.32,.13/(1+i*.2)));}
    else if(kind==='merge'){[293.66,440,587.33,880].forEach((f,i)=>note(t+i*.075,f,.7,.12));noise(t,.3,.07,'highpass',3500);}
    else if(kind==='complete'){[587.33,659.25,880,1174.66].forEach((f,i)=>note(t+i*.115,f,.55,.12));}
    else if(kind==='warning'){note(t,220,.13,.08,'triangle');note(t+.1,196,.16,.07,'triangle');}
    else{note(t,420,.045,.1,'triangle');noise(t,.05,.16,'lowpass',2000);}
  }
  function sync(){
    document.querySelectorAll('audio,video').forEach(a=>{a.muted=!enabled;});
    const menu=document.getElementById('menu-sound'),intro=document.getElementById('opening-sound');
    if(menu){menu.textContent=enabled?'Sound: on':'Sound: off';menu.setAttribute('aria-pressed',String(enabled));}
    if(intro){intro.textContent=enabled?'Sound on':'Sound off';intro.setAttribute('aria-pressed',String(enabled));}
  }
  function setEnabled(value){
    enabled=!!value;try{localStorage.setItem(KEY,enabled?'on':'off');}catch{}
    if(master)master.gain.setTargetAtTime(enabled?.48:0,context.currentTime,.01);
    if(!enabled){pendingPaper=null;voices.forEach(s=>{try{s.stop();}catch{}});voices.clear();}
    sync();updateMusic();document.dispatchEvent(new CustomEvent('ns-soundchange',{detail:{enabled}}));
    if(enabled){init();play('button');}return enabled;
  }
  root.NSAudio={play,setEnabled,setOpening,get enabled(){return enabled;}};
  const interactive='button,a,summary,[role="button"],[role="slider"],.jimmu-block,.chronology-slip,.variant-slip,.person-seal,.carried-scroll-object,.collation-roll,.ink-target,.generation-slot,.drop-slot';
  function kindFor(el){
    if(el.closest('.draft-roller,.record-roller,.collation-roll,.rolled-annal,.court-book-chest'))return 'scroll';
    if(el.closest('.archive-nav,.court-archive-entry,.court-approach,[data-move]'))return 'step';
    if(el.closest('.cycle-ring'))return 'wheel';
    if(el.closest('.court-red-seal'))return 'stamp';
    if(el.closest('[data-ink]'))return 'dip';
    if(el.closest('.ink-target,.desk-brush,[id*="brush"]'))return 'ink';
    if(el.closest('.archive-existing-scroll,.carried-scroll-object'))return 'scroll';
    if(el.closest('.jimmu-block,.chronology-slip,.variant-slip,.person-seal,.drop-slot'))return 'paper';
    return 'button';
  }
  let lastPointer=null,pointerTime=0;
  document.addEventListener('pointerdown',event=>{
    if(!enabled)return;init();
    const el=event.target.closest(interactive);
    if(!el||el.matches(':disabled,[aria-disabled="true"]')||el.closest('[data-step-locked="true"]')||el.matches('#menu-sound,#opening-sound'))return;
    lastPointer=el;pointerTime=performance.now();play(kindFor(el));
  },true);
  document.addEventListener('click',event=>{
    const el=event.target.closest(interactive);
    if(!el||el.matches(':disabled,[aria-disabled="true"],#menu-sound,#opening-sound')||el.closest('[data-step-locked="true"]'))return;
    if(el===lastPointer&&performance.now()-pointerTime<900)return;
    play(kindFor(el));
  },true);
  document.addEventListener('dragstart',event=>{if(!event.target.closest('[data-step-locked="true"]'))play('paper');},true);
  document.addEventListener('input',event=>{if(event.target.matches('#jimmu-year-input'))play('ink');},true);
  document.addEventListener('play',event=>{if(event.target.matches('audio,video'))event.target.muted=!enabled;if(event.target.id==='lineage-strings')duckMusic(3400);},true);
  document.addEventListener('visibilitychange',()=>{if(context){if(document.hidden)context.suspend().catch(()=>{});else if(enabled)context.resume().catch(()=>{});}updateMusic();});
  document.addEventListener('keydown',event=>{if(enabled&&event.isTrusted)init();},true);
  document.getElementById('menu-sound')?.addEventListener('click',()=>setEnabled(!enabled));
  sync();
})(window);
