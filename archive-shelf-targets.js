(function (root) {
  "use strict";
  // Complete visible cylinder silhouettes in the original 1671 × 941 artwork.
  const positions = {
    tradition:{cx:444,cy:294,rx:35,ry:39,points:[[392,273],[414,262],[435,256],[454,261],[473,277],[479,298],[468,322],[445,333],[423,329],[405,318],[392,300]]},
    poetry:{cx:830,cy:124,rx:35,ry:39,points:[[742,112],[755,101],[816,87],[838,89],[857,102],[865,122],[861,145],[846,158],[826,162],[745,155],[738,136]]},
    court:{cx:745,cy:686,rx:35,ry:39,points:[[627,668],[646,657],[730,649],[754,650],[775,665],[785,686],[777,708],[760,722],[741,725],[624,715],[619,690]]},
    list:{cx:1183,cy:513,rx:27,ry:29,points:[[1152,494],[1176,484],[1193,485],[1207,498],[1212,516],[1205,535],[1187,543],[1168,538],[1151,526]]},
    official:{cx:1064,cy:53,rx:35,ry:40,points:[[1047,16],[1069,14],[1087,25],[1195,63],[1210,80],[1220,103],[1214,110],[1135,78],[1095,80],[1083,94],[1058,94],[1035,80],[1027,59],[1031,35]]},
    foreign:{cx:800,cy:351,rx:30,ry:32,points:[[789,319],[811,317],[889,339],[909,351],[919,370],[912,385],[807,383],[784,378],[773,361],[773,339]]},
    ritual:{cx:835,cy:747,rx:33,ry:34,points:[[820,715],[842,712],[952,725],[969,736],[975,754],[966,769],[842,781],[820,777],[806,762],[802,740]]},
    medicine:{cx:1018,cy:870,rx:32,ry:33,points:[[1006,836],[1099,809],[1120,812],[1134,827],[1140,847],[1131,866],[1031,902],[1009,905],[990,889],[985,868],[990,848]]}
  };
  function polygon(point){return point.points.map(function(p){return p.join(',');}).join(' ');}
  function bounds(point){const xs=point.points.map(p=>p[0]),ys=point.points.map(p=>p[1]);return {x:Math.min(...xs)-7,y:Math.min(...ys)-7,width:Math.max(...xs)-Math.min(...xs)+14,height:Math.max(...ys)-Math.min(...ys)+14};}
  function project(point,width,height) {
    const scale = Math.max(width/1671,height/941);
    return {x:(width-1671*scale)/2+point.cx*scale,y:(height-941*scale)/2+point.cy*scale,rx:point.rx*scale,ry:point.ry*scale,scale:scale,width:1671*scale,height:941*scale};
  }
  const artworkCache=new Map();
  function loadArtwork(url){
    if(!artworkCache.has(url)){
      const image=new Image();image.src=url;
      const ready=image.decode().catch(function(error){artworkCache.delete(url);throw error;});
      artworkCache.set(url,ready);
    }
    return artworkCache.get(url);
  }
  function readinessGate(){let revision=0;return {cancel:function(){revision++;},wait:async function(jobs,reveal){const current=++revision;try{await Promise.all(jobs);if(current===revision)reveal();}catch(error){return false;}}};}
  function create(game,host,sources,options) {
    let zone = null, nodes = [];
    const gate=readinessGate();
    const foreground={tradition:[{cx:350,cy:279,rx:40,ry:42}],poetry:[{cx:799,cy:184,rx:35,ry:39}],court:[{cx:817,cy:684,rx:34,ry:37},{cx:695,cy:726,rx:35,ry:36}],list:[{cx:1140,cy:513,rx:27,ry:29},{cx:1164,cy:565,rx:29,ry:30}],official:[{cx:1000,cy:71,rx:35,ry:40}],foreign:[{cx:750,cy:351,rx:30,ry:33}],ritual:[{cx:778,cy:747,rx:33,ry:35}]};
    function layout() {
      if (!["west","east"].includes(zone)) return;
      const width = game.clientWidth,height = game.clientHeight;
      nodes.forEach(function (item) {
        const p = project(positions[item.source.key],width,height);
        game.style.setProperty("--shelf-width",p.width+"px"); game.style.setProperty("--shelf-height",p.height+"px");
        const shape=positions[item.source.key];
        if(item.restore){
          const p=project(item.restore,width,height);item.node.style.clipPath="ellipse("+p.rx+"px "+p.ry+"px at "+p.x+"px "+p.y+"px)";
        }else if(item.empty){
          const centre=shape.points.reduce((sum,q)=>[sum[0]+q[0]/shape.points.length,sum[1]+q[1]/shape.points.length],[0,0]);
          const pts=shape.points.map(function(q){const dx=q[0]-centre[0],dy=q[1]-centre[1],d=Math.hypot(dx,dy);const point=project({cx:q[0]+dx/d*7,cy:q[1]+dy/d*7,rx:0,ry:0},width,height);return point.x+'px '+point.y+'px';});
          item.node.style.clipPath='polygon('+pts.join(',')+')';
        }else{
          const box=bounds(shape),origin=project({cx:box.x,cy:box.y,rx:0,ry:0},width,height);
          item.node.style.left=origin.x+'px';item.node.style.top=origin.y+'px';item.node.style.width=box.width*p.scale+'px';item.node.style.height=box.height*p.scale+'px';
          item.node.style.clipPath='polygon('+shape.points.map(q=>(q[0]-box.x)/box.width*100+'% '+(q[1]-box.y)/box.height*100+'%').join(',')+')';
        }
      });
    }
    function render(next) {
      gate.cancel();zone = next; nodes = []; host.replaceChildren();host.hidden=true;host.dataset.artworkReady='false';
      game.setAttribute('aria-busy',String(['west','east'].includes(zone)));
      host.classList.toggle("shelf-background-targets",["west","east"].includes(zone));
      if (!["west","east"].includes(zone)) return;
      sources.filter(function (source) { return source.zone === zone; }).forEach(function (source) {
        if (options.removed(source)) {
          const patch = document.createElement("div"); patch.className="archive-empty-shelf-slot"; patch.dataset.key=source.key;
          patch.style.backgroundImage="url(assets/archive-"+(zone === "west" ? "west" : "east")+"-empty-v2.webp)";
          patch.setAttribute("aria-label","Empty shelf position: "+source.label); patch.setAttribute("role","img");
          host.append(patch); nodes.push({source:source,node:patch,empty:true});
          (foreground[source.key]||[]).forEach(function(point){const restore=document.createElement('div');restore.className='archive-empty-shelf-slot archive-neighbour-preserve';restore.style.backgroundImage='url(assets/archive-shelf-'+(zone==='west'?'left':'right')+'-v4.webp)';restore.setAttribute('aria-hidden','true');host.append(restore);nodes.push({source:source,node:restore,restore:point});});
          return;
        }
        const button=document.createElement("button"); button.type="button"; button.className="archive-existing-scroll"; button.dataset.key=source.key;
        button.setAttribute("aria-label",source.label);
        const shape=positions[source.key],box=bounds(shape);
        button.innerHTML='<svg viewBox="'+[box.x,box.y,box.width,box.height].join(' ')+'" aria-hidden="true"><polygon points="'+polygon(shape)+'"/></svg>';
        button.addEventListener("pointerenter",function () { options.enter(source,button); });
        button.addEventListener("focus",function () { options.enter(source,button); });
        button.addEventListener("pointerleave",options.leave); button.addEventListener("blur",options.leave);
        button.addEventListener("click",function () { options.collect(source,button); });
        host.append(button); nodes.push({source:source,node:button,empty:false});
      });
      layout();
      const room=zone,art='assets/archive-shelf-'+(room==='west'?'left':'right')+'-v4.webp';
      const empty='assets/archive-'+(room==='west'?'west':'east')+'-empty-v2.webp';
      gate.wait([loadArtwork(art),loadArtwork(empty)],function(){
        if(options.signal.aborted||zone!==room)return;
        requestAnimationFrame(function(){if(options.signal.aborted||zone!==room)return;layout();host.hidden=false;host.dataset.artworkReady='true';game.setAttribute('aria-busy','false');});
      });
    }
    const observer=new ResizeObserver(layout); observer.observe(game);
    options.signal.addEventListener("abort",function () { observer.disconnect();gate.cancel(); },{once:true});
    return {render:render};
  }
  const api={positions:positions,project:project,create:create,readinessGate:readinessGate};
  if (typeof module === "object" && module.exports) module.exports=api;
  root.NSArchiveShelfTargets=api;
})(typeof window !== "undefined" ? window : globalThis);
