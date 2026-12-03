(() => {
  'use strict';
  const root = document.getElementById('opening-cinematic');
  if (!root) return;
  const viewport = root.querySelector('.opening-viewport');
  const gate = root.querySelector('.opening-gate');
  const start = root.querySelector('#opening-start');
  const soundButton = root.querySelector('#opening-sound');
  const game = document.getElementById('game');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pairs = [
    [['izanagi','Izanagi',70],['izanami','Izanami',59]],
    [['amaterasu','Amaterasu',69],['susanoo','Susanoo',67]],
    [['ninigi','Ninigi',59],['jimmu','Emperor Jimmu',68]]
  ];
  const names={izanagi:'伊邪那岐',izanami:'伊邪那美',amaterasu:'天照大神',susanoo:'须佐之男',ninigi:'琼琼杵尊',jimmu:'神武天皇'};
  const audio = new Audio('assets/opening-koto.mp3');
  audio.preload = 'auto'; audio.volume = .65; audio.id='opening-score'; audio.hidden=true; root.append(audio);
  let muted = window.NSAudio ? !window.NSAudio.enabled : false, playing = false, animations = [], finishTimer = null;
  let elapsedBeforePause=0, runStarted=0;
  const scenes = pairs.map((pair,i) => {
    const scene = document.createElement('div');
    scene.className = 'opening-scene'; scene.style.zIndex = 3-i;
    scene.style.visibility = i ? 'hidden' : 'visible';
    const sky = new Image(); sky.className='opening-sky'; sky.src='assets/opening-sky.png'; sky.alt='';
    scene.append(sky);
    pair.forEach(([file,name,height],side) => {
      const card = new Image(); card.src=`assets/opening-${file}.png`; card.alt=name;
      card.className=`opening-card${side ? ' right' : ''}`; card.style.height=`${height}%`;
      scene.append(card);
      const label=document.createElement('div');label.className='opening-name'+(side?' right':'');
      label.innerHTML='<b lang="zh">'+names[file]+'</b><small lang="en">'+name+'</small>';
      scene.append(label);
    });
    viewport.append(scene); return scene;
  });
  function stop() {
    clearTimeout(finishTimer); animations.forEach(a => a.cancel()); animations=[];
    playing=false; audio.pause(); root.hidden=true; game.inert=false;
    window.NSAudio?.setOpening(false);
    document.body.classList.remove('opening-active');
  }
  function finish() {
    stop();
    document.getElementById('new-game')?.focus({preventScroll:true});
  }
  function animate(el,frames,options) {
    const a=el.animate(frames,{fill:'both',...options}); animations.push(a); return a;
  }
  function play() {
    animations.forEach(a=>a.cancel()); animations=[]; clearTimeout(finishTimer);
    window.NSAudio?.setOpening(true);
    playing=true; elapsedBeforePause=0; runStarted=performance.now(); root.hidden=false; gate.hidden=true; game.inert=true;
    document.body.classList.add('opening-active');
    audio.currentTime=0; audio.muted=muted;
    audio.play().catch(()=>{soundButton.textContent='Enable sound';});
    const segment=4200, total=14300;
    scenes.forEach((scene,i) => {
      scene.style.visibility='visible';
      // Every pair shares the original cloud image, so its feet and platform move together.
      const delay=i*segment;
      animate(scene,[
        {opacity:0,transform:'scale(1)',offset:0,filter:'blur(0px)'},
        {opacity:1,transform:'scale(1.01)',offset:.08,filter:'blur(0px)'},
        {opacity:1,transform:'scale(1.045)',offset:.57,filter:'blur(0px)'},
        {opacity:1,transform:reduced?'scale(1)':'scale(1.12)',offset:.72,filter:'blur(0px)'},
        {opacity:i===2?1:0,transform:reduced?'scale(1)':'scale(3.4)',offset:1,filter:reduced?'blur(0px)':'blur(18px)'}
      ],{duration:i===2?5900:segment+350,delay,easing:'linear'});
      scene.querySelectorAll('.opening-card').forEach((card,side) => {
        const base='translateX(-50%) perspective(1100px) ';
        animate(card,[
          {opacity:0,transform:base+'rotateX(-89deg)',offset:0},
          {opacity:1,transform:base+'rotateX(-78deg)',offset:.12},
          {opacity:1,transform:base+'rotateX(3deg) skewX(.5deg)',offset:.75},
          {opacity:1,transform:base+'rotateX(-1deg)',offset:.9},
          {opacity:1,transform:base+'rotateX(0deg)',offset:1}
        ],{duration:reduced?250:1300,delay:delay+450+side*720,easing:'cubic-bezier(.22,.7,.3,1)'});
      });
      scene.querySelectorAll('.opening-name').forEach((label,side)=>{
        animate(label,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,delay:delay+1450+side*720,easing:'ease-out'});
      });
    });
    animate(root,[{opacity:1},{opacity:0}],{duration:400,delay:total-400,easing:'ease-in'});
    finishTimer=setTimeout(finish,total);
    root.querySelector('#opening-skip').focus({preventScroll:true});
  }
  soundButton.addEventListener('click',()=>{
    muted=!muted;
    if(window.NSAudio)window.NSAudio.setEnabled(!muted);
    audio.muted=muted;
    if(playing&&!muted)audio.play().catch(()=>{});
    soundButton.textContent=muted?'Sound off':'Sound on';soundButton.setAttribute('aria-pressed',String(!muted));
  });
  document.addEventListener('ns-soundchange',()=>{muted=!window.NSAudio.enabled;audio.muted=muted;});
  root.querySelector('#opening-skip').addEventListener('click',finish);
  start.addEventListener('click',play);
  document.addEventListener('keydown',e=>{if(!root.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish();}},true);
  // Pause the film and score together when switching tabs.
  document.addEventListener('visibilitychange',()=>{
    if(!playing)return;
    if(document.hidden){
      elapsedBeforePause+=performance.now()-runStarted;
      animations.forEach(a=>{if(a.playState==='running')a.pause();}); audio.pause(); clearTimeout(finishTimer);
    }else{
      runStarted=performance.now();
      animations.forEach(a=>{if(a.playState==='paused')a.play();}); audio.play().catch(()=>{});
      finishTimer=setTimeout(finish,Math.max(0,14300-elapsedBeforePause));
    }
  });
  const replay=document.createElement('button'); replay.id='opening-replay';
  replay.textContent='Replay opening'; replay.addEventListener('click',play);
  document.getElementById('title-screen').append(replay);
  game.inert=true;
  Promise.all([...Array.from(viewport.querySelectorAll('img'),img=>img.decode()),document.fonts.load('30px "Opening Brush Kai"')]).then(()=>{
    start.disabled=false; start.textContent='Enter';
    gate.querySelector('p').textContent='A journey into the chronicle';
  }).catch(()=>{
    start.textContent='Retry loading'; start.disabled=false;
    start.onclick=()=>location.reload();
    gate.querySelector('p').textContent='The artwork could not load. Retry or skip to the menu.';
    start.removeEventListener('click',play);
  });
})();
