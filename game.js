'use strict';

(() => {
  const $=id=>document.getElementById(id);
  const N=Nightwalk,view=$('view'),renderer=createRenderer(view);
  const radar=$('radar'),map=radar.getContext('2d'),panel=$('panel');
  const pack=window.NIGHTWALK_PACK;
  const levels=pack?[{name:pack.title,map:pack.map.split('\n'),hint:'Собери все ключи и найди зелёную дверь.'}]:N.levels;
  const hasGuard=!pack || pack.map.includes('H');
  if(pack){
    document.title=pack.title;
    const logo=$('wordmark');
    logo.textContent=pack.title;logo.classList.add('personal');logo.setAttribute('aria-label',pack.title);
    $('byline').textContent=pack.author||'Nightwalk Studio';
    for(const id of ['prev','next','edit','studioLink'])$(id).hidden=true;
    if(!hasGuard)$('mode').hidden=true;
  }
  const held=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const title={
    rows:['################','#..............#','#..............#','#..............#','################'],
    x:1.7,y:2.5,a:0,
    items:[{type:'H',x:4.86,y:2.64},{type:'B',x:2.86,y:2.54},{type:'X',x:13,y:1.66}]
  };
  const pad=n=>String(n).padStart(2,'0');
  const format=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60));
  const key=k=>'nightwalk.v2.'+(pack?pack.map+'.':'')+k;
  function read(k,fallback) {
    try{return localStorage.getItem(key(k))??fallback}catch{return fallback}
  }
  function write(k,value) {
    try{localStorage.setItem(key(k),String(value))}catch{/* Play without persistence. */}
  }
  let sector=Number(read('sector','0'));
  if(!Number.isInteger(sector) || !levels[sector])sector=0;
  let chase=hasGuard && read('chase','1')==='1',sound=read('sound','1')==='1',mapOn=read('radar','1')==='1';
  let scene='menu',s,custom='',shared=false,previous=0,lastCover=-Infinity,lastMap=0;
  let noteUntil=0,bob=0,stride=0,beat=0,alertTime=0,quality=1,avg=16;
  let dragId=null,dragX=0,joyX=0,joyY=0,runTouch=false;
  let audio,master,noiseBank;

  // Decode the embedded MP3 once after a gesture. Keep music on its own gain bus.
  let musicBus,musicStarted=false,musicTarget=-1;
  const slider=$('musicLevel');
  slider.value=read('volume','35');
  $('musicValue').textContent=slider.value+'%';
  $('mixer').hidden=!window.NIGHTWALK_AUDIO || !window.AudioContext;
  function mix(threat=0) {
    if(!musicBus)return;
    const amount=(!sound || document.hidden)?0:Number(slider.value)*.0065*
      (scene==='paused'?.25:scene==='playing'?1-.65*threat:.72);
    if(Math.abs(musicTarget-amount)<.002 && amount!==0 || musicTarget===amount)return;
    musicTarget=amount;
    musicBus.gain.setTargetAtTime(amount,audio.currentTime,amount?.25:.04);
  }
  async function playMusic(){
    if(!audio || musicStarted || !window.NIGHTWALK_AUDIO || !Number(slider.value))return;
    musicStarted=true;
    try{
      const bytes=Uint8Array.from(atob(window.NIGHTWALK_AUDIO),v=>v.charCodeAt(0));
      const buffer=await audio.decodeAudioData(bytes.buffer);
      const src=audio.createBufferSource();
      src.buffer=buffer;src.loop=true;
      // Avoid a discontinuity when the browser keeps MP3 encoder padding.
      const edge=Math.floor(buffer.sampleRate*.009);
      for(let c=0;c<buffer.numberOfChannels;c++){
        const samples=buffer.getChannelData(c);
        for(let i=0;i<edge;i++){
          samples[i]*=i/edge;samples[samples.length-1-i]*=i/edge;
        }
      }
      musicBus=audio.createGain();musicBus.gain.value=0;
      src.connect(musicBus);musicBus.connect(audio.destination);src.start();
      $('musicInfo').textContent='Фоновая музыка · 0 выключает трек';
      mix();
    }catch{
      $('musicInfo').textContent='Браузер не смог воспроизвести трек';
    }
  }
  slider.oninput=()=>{
    $('musicValue').textContent=slider.value+'%';
    write('volume',slider.value);unlock();mix();
    if(!sound)$('musicInfo').textContent='Общий звук выключен';
  };
  document.addEventListener('pointerdown',e=>{if(!$('mixer').contains(e.target))$('mixer').open=false});
  document.addEventListener('visibilitychange',()=>mix());
  // Sound effects use a separate bus so setting the music level to zero preserves cues.
  function unlock() {
    if(!sound || !window.AudioContext)return;
    try {
      if(!audio){
        audio=new AudioContext();
        master=audio.createGain();master.gain.value=.33;master.connect(audio.destination);
        noiseBank=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
        const data=noiseBank.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      playMusic();
    }catch{sound=false;paintSound()}
  }
  function effect(freq,end,length,volume,noise=false) {
    if(!sound || !audio || audio.state!=='running')return;
    const now=audio.currentTime,env=audio.createGain();
    const node=noise?audio.createBufferSource():audio.createOscillator();
    const filter=noise?audio.createBiquadFilter():node;
    if(noise){node.buffer=noiseBank;node.connect(filter)}
    else node.type='sine';
    filter.frequency.setValueAtTime(freq,now);
    filter.frequency.exponentialRampToValueAtTime(end,now+length);
    env.gain.setValueAtTime(.001,now);
    env.gain.linearRampToValueAtTime(volume,now+.012);
    env.gain.exponentialRampToValueAtTime(.001,now+length);
    filter.connect(env);env.connect(master);node.start();node.stop(now+length);
  }
  function paintSound(){
    $('waves').style.display=sound?'':'none';
    $('mute').style.display=sound?'none':'';
    $('sound').setAttribute('aria-label',sound?'Выключить звук':'Включить звук');
    $('sound').setAttribute('aria-pressed',String(sound));
  }
  $('sound').onclick=()=>{
    sound=!sound;write('sound',+sound);unlock();paintSound();
    if(master)master.gain.value=sound?.33:0;
    if(musicStarted && musicBus)$('musicInfo').textContent=sound?'Фоновая музыка · 0 выключает трек':'Общий звук выключен';
    mix();effect(440,700,.13,.16);
  };
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{ $('full').hidden=true }
  };
  document.onfullscreenchange=()=>$('full').setAttribute('aria-label',document.fullscreenElement?'Свернуть':'На весь экран');
  const recordKey=()=>'record-'+sector+'-'+Number(chase);
  const levelText=()=>levels[sector].map.join('\n');

  function size() {
    const ratio=innerWidth/innerHeight,cover=scene==='menu';
    const budget=cover?1090000:390000*quality;
    const w=Math.round(Math.min(innerWidth*(devicePixelRatio||1),Math.sqrt(budget*ratio),1920));
    renderer.resize(Math.max(1,w),Math.max(1,Math.round(w/ratio)));
    lastCover=-Infinity;
  }
  addEventListener('resize',size);
  function setScene(value) {
    scene=value;
    const menu=value==='menu';
    document.body.classList.toggle('play',!menu);
    for(const id of ['camera','menu','footer','help']) $(id).hidden=!menu;
    for(const id of ['score','hud','mapToggle','pause']) $(id).hidden=menu;
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
    resetInput();
    size();
  }
  function updateMenu() {
    $('name').textContent=pack?'Ключи: '+pack.map.split('K').slice(1).length:levels[sector].name;
    $('number').textContent=pack?'Nightwalk Studio':'Этаж '+pad(sector+1)+' / 03';
    $('mode').setAttribute('aria-pressed',String(chase));
    $('mode').querySelector('span').textContent=chase?'С погоней':'Без погони';
    $('brief').textContent=chase?'Найди ключи и доберись до выхода. В темноте за тобой охотится страж.':
      'Исследуй этаж без стражей. Собери все ключи и найди зелёную дверь.';
    const best=Number(read(recordKey(),0));
    $('record').textContent=best?'Лучшее время  '+format(best):'';
    write('sector',sector);
  }
  function mainMenu() {
    panel.close();
    if(shared) {
      try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
    }
    shared=false;custom='';
    updateMenu();setScene('menu');
  }
  function changeLevel(delta) {
    sector=(sector+delta+levels.length)%levels.length;
    updateMenu();effect(125,60,.08,.4);
  }
  $('prev').onclick=()=>changeLevel(-1);
  $('next').onclick=()=>changeLevel(1);
  $('mode').onclick=()=>{
    chase=!chase;write('chase',+chase);updateMenu();
  };
  function tip(message,seconds=2){
    $('message').textContent=message;
    noteUntil=s.time+seconds;
  }
  function start(source=''){
    unlock();
    panel.close();
    custom=source;
    s=N.parse(source||levelText());
    bob=stride=beat=alertTime=0;
    avg=16;quality=1;
    setScene('playing');
    $('chapter').textContent=custom?'Своя карта':pad(sector+1)+' / '+levels[sector].name;
    radar.hidden=!mapOn;
    $('mapToggle').setAttribute('aria-pressed',String(mapOn));
    $('alert').hidden=true;
    tip(custom || !chase?'Собери все ключи и найди выход.':levels[sector].hint,3.6);
    effect(110,38,.5,.35);
    drawMap();syncHud();
  }
  $('start').onclick=()=>start();
  function modal(tag,title,description,buttons,cancel) {
    resetInput();
    $('kicker').textContent=tag;
    $('panelTitle').textContent=title;
    $('details').textContent=description;
    $('choices').replaceChildren();
    buttons.forEach(([name,action],i)=>{
      const button=document.createElement('button');
      button.textContent=name;
      if(i===0)button.className='primary';
      button.onclick=()=>{panel.close();action()};
      $('choices').append(button);
    });
    panel.oncancel=e=>{e.preventDefault();panel.close();cancel()};
    panel.showModal();
  }
  const helpText='Подойди к золотому ключу, чтобы подобрать его. Зелёная дверь откроется, когда соберёшь все ключи.\n\nСтраж просыпается с первым ключом или через 15 секунд. Спрячься за углом и не беги рядом. Поимка возвращает на старт и добавляет 5 секунд. Ключи остаются.\n\nWASD — ходьба, Shift — бег, стрелки или перетаскивание — поворот. M — карта, Esc — пауза, F — полный экран, N — звук.\n\nТелефон: джойстик слева, поворот свайпом справа. Геймпад: стики, A — бег, Y — карта, Menu — пауза.';
  $('guide').onclick=$('help').onclick=()=>modal('Управление','Как играть',helpText,[['Понятно',()=>{}]],()=>{});
  const workshop=createWorkshop({read,write,play:start,back:mainMenu});
  $('edit').onclick=()=>workshop(levelText(),sector);
  function backToEditor(){workshop(levelText(),sector,true)}
  function resume(){scene='playing';previous=performance.now();resetInput();unlock()}
  function pause(){
    if(scene!=='playing')return;
    scene='paused';
    const options=[['Продолжить',resume],['Начать заново',()=>start(custom)]];
    if(custom && !shared)options.push(['В редактор',backToEditor]);
    options.push(['В меню',mainMenu]);
    modal(custom?'Своя карта':levels[sector].name,'Пауза',
      'Ключи: '+s.keys+' / '+s.total+'    ·    Время: '+format(s.time)+'\n\n'+
      (chase?'Страж слышит бег. Сверни за угол и двигайся тихо.':'Режим исследования без погони.'),options,resume);
  }
  $('pause').onclick=pause;
  function complete(){
    scene='won';
    const best=Number(read(recordKey(),0));
    const record=!custom && (!best || best>s.time);
    if(record) write(recordKey(),s.time);
    const final=!custom && sector===levels.length-1;
    const options=[];
    if(!custom && !final) options.push(['Следующий этаж',()=>{changeLevel(1);start()}]);
    if(custom && !shared)options.push(['В редактор',backToEditor]);
    options.push(['Ещё раз',()=>start(custom)],['В меню',mainMenu]);
    modal(record?'Личный рекорд':'Выход найден',final?'Ты выбрался!':'Этаж пройден',
      'Время: '+format(s.time)+'    ·    Ключи: '+s.keys+' / '+s.total+
      '\nПоимок: '+s.caught+'    ·    Штраф учтён: '+s.caught*5+' с',options,mainMenu);
    effect(180,960,.62,.23);
  }
  function resetInput(){
    held.clear();dragId=null;joyX=joyY=0;runTouch=false;
    $('pad').firstElementChild.style.transform='';
  }
  addEventListener('blur',()=>{resetInput();pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  $('mapToggle').onclick=()=>{
    mapOn=!mapOn;write('radar',+mapOn);
    radar.hidden=!mapOn;
    $('mapToggle').setAttribute('aria-pressed',String(mapOn));
    if(mapOn)drawMap();
  };
  addEventListener('keydown',e=>{
    if(e.target===slider && e.code.startsWith('Arrow'))return;
    if(e.code==='Escape' && $('mixer').open){$('mixer').open=false;return}
    if(panel.open || $('workshop').open || e.metaKey || e.ctrlKey || e.altKey)return;
    if(!e.repeat && e.code==='KeyF')$('full').click();
    if(!e.repeat && e.code==='KeyN')$('sound').click();
    if(scene!=='playing')return;
    if(!e.repeat && e.code==='Escape'){e.preventDefault();pause();return}
    if(!e.repeat && e.code==='KeyM')$('mapToggle').click();
    if(/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)){
      e.preventDefault();held.add(e.code);
    }
  });
  addEventListener('keyup',e=>held.delete(e.code));
  view.onpointerdown=e=>{
    if(scene!=='playing' || dragId!==null)return;
    view.setPointerCapture(e.pointerId);
    dragId=e.pointerId;dragX=e.clientX;
  };
  view.onpointermove=e=>{
    if(e.pointerId!==dragId || scene!=='playing')return;
    s.a+=(e.clientX-dragX)*4.2/Math.min(innerWidth,950);
    dragX=e.clientX;
  };
  view.onlostpointercapture=()=>{dragId=null};
  const stick=$('pad');
  function stickMove(e) {
    if(!stick.hasPointerCapture(e.pointerId))return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const len=Math.max(33,Math.hypot(x,y));
    joyX=x/len;joyY=-y/len;
    stick.firstElementChild.style.transform='translate('+joyX*32+'px,'+(-joyY*32)+'px)';
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stickMove(e)};
  stick.onpointermove=stickMove;
  stick.onlostpointercapture=()=>{joyX=joyY=0;stick.firstElementChild.style.transform=''};
  $('run').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);runTouch=true};
  $('run').onlostpointercapture=()=>{runTouch=false};
  let padButtons=[];
  function gamepad() {
    let p;
    try{p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{}
    const down=i=>!!p?.buttons[i]?.pressed;
    const hit=i=>down(i) && !padButtons[i];
    if(hit(9)){
      if(scene==='paused' && panel.open){panel.close();resume()}
      else if(scene==='playing')pause();
      else if(scene==='menu' && !panel.open && !$('workshop').open)start();
    }
    if(hit(3) && scene==='playing')$('mapToggle').click();
    padButtons=p?.buttons.map(b=>b.pressed)||[];
    const axis=i=>Math.abs(p?.axes[i]||0)>.16?p.axes[i]:0;
    return {x:axis(0),y:-axis(1),turn:axis(2),run:down(0)};
  }
  function drawMap() {
    if(!mapOn)return;
    const scale=Math.min(32,Math.floor(900/Math.max(s.w,s.rows.length)));
    if (radar.width!==s.w*scale || radar.height!==s.rows.length*scale) {
      radar.width=s.w*scale;radar.height=s.rows.length*scale;
    }
    map.setTransform(scale,0,0,scale,0,0);
    map.fillStyle='#091218';map.fillRect(0,0,s.w,s.rows.length);
    map.fillStyle='#38505a';
    s.rows.forEach((line,y)=>{for(let x=0;x<line.length;x++)if(line[x]==='#')map.fillRect(x,y,1.01,1.01)});
    for(const obj of s.items){
      map.fillStyle=obj.type==='X'?'#60ffb6':'#ffcb55';
      map.fillRect(obj.x-.32,obj.y-.32,.64,.64);
    }
    if(chase)for(const h of s.hunters)if(h.memory){
      map.fillStyle='#ff583d';map.beginPath();map.arc(h.x,h.y,.32,0,7);map.fill();
    }
    map.save();map.translate(s.x,s.y);map.rotate(s.a);
    map.fillStyle='#fff';map.beginPath();map.moveTo(.56,0);map.lineTo(-.38,-.4);
    map.lineTo(-.24,0);map.lineTo(-.38,.4);map.fill();map.restore();
  }
  function syncHud(){
    $('keys').textContent=s.keys+' / '+s.total;
    $('timer').textContent=format(s.time);
    $('energy').firstElementChild.style.transform='scaleX('+s.energy+')';
    $('energy').hidden=s.energy>=1;
    if(s.time>=noteUntil)$('message').textContent='';
    $('alert').hidden=alertTime<=s.time;
  }
  function simulate(dt,input){
    const x=s.x,y=s.y;
    const event=N.step(s,input,dt,chase?[.88,1.13,1.35][sector]:0);
    const distance=Math.hypot(s.x-x,s.y-y);
    if(distance>0 && event!=='caught'){
      stride+=distance;
      if(stride>.88){stride=0;effect(s.running?390:230,55,.16,.25,true)}
    }
    bob+=((distance>0 && !reduced.matches?Math.sin(stride*7)*.008:0)-bob)*.32;
    if(event==='key'){
      tip(s.keys===s.total?'Все ключи на месте. Найди зелёный выход.':'Ключ найден  ·  '+s.keys+' / '+s.total);
      effect(1400,2700,.2,.13);
    }else if(event==='win'){
      complete();
    }else if(event==='caught'){
      tip('Страж поймал тебя. +5 с. Ключи сохранены.',3);
      effect(2100,35,.65,.65,true);alertTime=0;
    }else if(event==='locked' && s.time>=noteUntil){
      tip('Дверь закрыта. Осталось ключей: '+(s.total-s.keys),1.5);
    }
  }
  function frame(now) {
    const elapsed=now-previous;
    previous=now;
    const game=gamepad();
    if(scene==='menu' && !document.hidden){
      if(now-lastCover>1000/12 && (!reduced.matches || lastCover<0)){
        lastCover=now;
        title.a=reduced.matches?0:.021*Math.sin(now/6500);
        renderer.draw(title,now/1000,{cover:true,offset:innerHeight>innerWidth?-.04:.18});
      }
      $('clock').textContent='23:47:'+pad(Math.floor(now/1000)%60);
    }else if(scene==='playing'){
      const h=code=>Number(held.has(code));
      const input={
        forward:(h('KeyW')||h('ArrowUp'))-(h('KeyS')||h('ArrowDown'))+joyY+game.y,
        side:h('KeyD')-h('KeyA')+joyX+game.x,
        turn:h('ArrowRight')-h('ArrowLeft')+game.turn*1.45,
        run:runTouch||game.run||h('ShiftLeft')||h('ShiftRight')
      };
      for(let t=Math.min(elapsed,120);t>0 && scene==='playing';t-=20)
        simulate(Math.min(t,20)/1000,input);
      let danger=0;
      if(chase)for(const enemy of s.hunters)if(enemy.memory){
        danger=Math.max(danger,1-Math.min(1,Math.hypot(enemy.x-s.x,enemy.y-s.y)/5));
        alertTime=s.time+.18;
      }
      if(danger && beat<s.time){effect(92,38,.24,.6);beat=s.time+.88-.56*danger}
      renderer.draw(s,now/1000,{sector,bob,danger:reduced.matches?0:danger,calm:!chase});
      syncHud();
      if(now-lastMap>60){drawMap();lastMap=now}
      // Keep controls responsive on lower-power phones.
      avg=.96*avg+.04*Math.min(100,elapsed);
      if(avg>35 && quality>.46){quality*=.74;avg=16;size()}
    }
    mix(scene==='playing' && alertTime>s.time?1:0);
    requestAnimationFrame(frame);
  }

  paintSound();mainMenu();
  if(!pack && location.hash.startsWith('#map=')){
    try{
      if(location.hash.length>6000)throw Error();
      const source=atob(location.hash.slice(5));
      const parsed=N.parse(source);
      shared=true;
      modal('Карта по ссылке','Своя карта',
        parsed.w+' × '+parsed.rows.length+'   ·   Ключи: '+parsed.total+'   ·   Стражи: '+parsed.hunters.length,
        [['С погоней',()=>{chase=true;start(source)}],['Без погони',()=>{chase=false;start(source)}],['В меню',mainMenu]],mainMenu);
    }catch{
      modal('Карта по ссылке','Ошибка карты','Ссылка повреждена или уровень нельзя пройти.',[['В меню',mainMenu]],mainMenu);
    }
  }
  requestAnimationFrame(frame);
})();
