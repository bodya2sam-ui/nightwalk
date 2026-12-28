'use strict';
(() => {
  const $=id=>document.getElementById(id), canvas=$('paint'), ctx=canvas.getContext('2d');
  const colors={'#':'#425963','.':'#0e1a20',S:'#8ad1ff',X:'#83e5bc',K:'#ffcc65',H:'#ff754e'};
  const brushes=['#','.','S','K','H','X'];
  const english={
    examples:'Load a template…',home:'← Play',title:'Maze workshop',subtitle:'Draw a level, play it in first person and take the game with you.',
    play:'Playtest',build:'Get HTML game',gen:'Generator',code:'Seed',width:'Width',height:'Height',
    loops:'Extra passages',keys:'Keys',guards:'Guards',generate:'Generate maze',
    repeat:'Use the same seed and settings to recreate the same maze.',
    blank:'Blank',import:'Open TXT',text:'Edit map text',apply:'Apply',
    undo:'↶ Undo',redo:'↷ Redo',route:'Route',dead:'Dead ends',reach:'Reachable cells',
    publish:'Your game',gameTitle:'Title',author:'Creator or team',music:'Music · After Hours',
    offline:'A single offline HTML game with Russian in-game controls. Open it locally or upload it to itch.io.',
    share:'Share map ↗',export:'Data exports',
    formats:'SVG uses the route toggle. CSV contains walls, JSON has entities and the path. Tiled includes collisions and spawns.',
    foot:'No sign-in · Drafts stay in this browser',privacy:'Only the level grid goes into the link. The title and author stay local.',
    copy:'Copy link',close:'Close'
  };
  const dictionary=[...document.querySelectorAll('[data-t]')].map(el=>[el,el.textContent]);
  const presets={
    foyer:{seed:'FOYER',width:11,height:9,keys:1,guards:0,loops:18,gameTitle:'Foyer'},
    shift:{seed:'23:47',width:21,height:15,keys:3,guards:1,loops:18,gameTitle:'Night Shift'},
    vault:{seed:'NIGHT',width:25,height:17,keys:5,guards:2,loops:24,gameTitle:'Vault'}
  };
  const chosen=new URLSearchParams(location.search).get('example');
  const example=Object.hasOwn(presets,chosen)?presets[chosen]:null;
  const incoming=location.hash.startsWith('#map=');
  // A shared example must never overwrite the visitor's personal draft.
  const store='nw.studio.v1'+(example?'.example.'+chosen:incoming?'.shared':'');
  let preferences={};
  try{preferences=JSON.parse(localStorage.getItem(store)||'{}')||{}}catch{}
  let en=preferences.en??(!/^(ru|uk|be)/i.test(navigator.language));
  const lang=(a,b)=>en?b:a;
  let cells=[],report,brush='#',history=[],redo=[],show=true,last,paintId=null,flash;
  const text=()=>cells.join('\n');
  const fields=['seed','width','height','loops','keys','guards','gameTitle','author'];
  const values=()=>Object.fromEntries(fields.map(k=>[k,$(k).value]));
  const set=(rows,x,y,c)=>{rows[y]=rows[y].slice(0,x)+c+rows[y].slice(x+1)};
  function persist(){
    try{
      localStorage.setItem(store,JSON.stringify({en,config:values(),music:$('track').checked,
        map:report?text():preferences.map}));
      if(report)preferences.map=text();
    }catch{
      document.querySelector('[data-t=foot]').textContent=lang('Хранилище недоступно. Сохрани TXT.','Storage disabled. Save a TXT copy.');
    }
  }
  function toast(msg){
    clearTimeout(flash);$('status').textContent=msg;
    flash=setTimeout(()=>$('status').textContent='',3800);
  }
  function explain(err) {
    if(!en)return err.message;
    const message=err.message;
    if(/стен|краям/i.test(message))return 'Close the outer border with walls (#).';
    if(/старт/.test(message))return 'Use exactly one start S and one exit X.';
    if(/строке/.test(message))return 'An object in row '+message.match(/\d+/)?.[0]+' is unreachable.';
    if(/ключ/.test(message))return 'Add at least one key K.';
    if(/страж/.test(message))return 'Up to eight guards are supported.';
    if(/символ|прямоугольник/.test(message))return 'Use a 5×5 to 64×64 rectangle of # . S K X H characters.';
    return message;
  }
  function draw(){
    const h=cells.length,w=cells[0].length;
    const available=Math.max(130,$('stage').clientWidth-24);
    const px=Math.min(available/w,Math.max(285,innerHeight*.52)/h,60);
    const tile=Math.min(88,Math.max(14,Math.ceil(px*(devicePixelRatio||1))));
    canvas.style.width=w*px+'px';canvas.style.height=h*px+'px';
    if(canvas.width!==w*tile || canvas.height!==h*tile){
      canvas.width=w*tile;canvas.height=h*tile;
    }
    ctx.setTransform(tile,0,0,tile,0,0);
    ctx.fillStyle='#1c2d34';ctx.fillRect(0,0,w,h);
    cells.forEach((row,y)=>[...row].forEach((v,x)=>{
      ctx.fillStyle=v==='#'?colors['#']:colors['.'];
      ctx.fillRect(x+.018,y+.018,.965,.965);
      if(v==='#' && cells[y-1]?.[x]!=='#'){
        ctx.fillStyle='#63808a';ctx.fillRect(x+.02,y+.02,.96,.075);
      }
    }));
    if(report && paintId===null){
      ctx.fillStyle='#b9503d77';
      for(const i of report.isolated)ctx.fillRect(i%w,Math.floor(i/w),1,1);
      if(show){
        ctx.strokeStyle='#79dec3';ctx.lineWidth=.115;ctx.lineCap='round';ctx.lineJoin='round';
        ctx.beginPath();
        for(const i of report.route)ctx.lineTo(i%w+.5,Math.floor(i/w)+.5);
        ctx.stroke();
      }
    }
    ctx.font='bold 0.52px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    cells.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(!'SKHX'.includes(c))return;
      ctx.fillStyle=colors[c];ctx.beginPath();ctx.arc(x+.5,y+.5,.39,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#0b1317';ctx.fillText(c,x+.5,y+.54);
    }));
  }
  function review(){
    let message='';
    try{report=MazeKit.analyze(text())}catch(e){report=null;message=explain(e)}
    $('dims').textContent=cells[0].length+' × '+cells.length;
    $('steps').textContent=report?.steps??'—';
    $('stepLabel').textContent=report && !report.exact?lang('Длина пути','Walk length'):lang('Минимум шагов','Minimum steps');
    $('reach').textContent=report?.reachable??'—';
    $('dead').textContent=report?.deadEnds.length??'—';
    if(report){
      message=report.isolated.length?
        lang('Недоступных пустых клеток: ','Isolated empty tiles: ')+report.isolated.length:
        lang('✓ Все объекты доступны.','✓ All objects reachable.');
      message+=' '+(report.exact?lang('Маршрут через ключи без учёта стражей.','Route visits every key, ignoring guards.'):
        lang('Больше 10 ключей: показан возможный путь, без гарантии минимума.','Over 10 keys: showing a feasible walk, not necessarily the shortest.'));
    }
    $('health').textContent=message;$('health').classList.toggle('invalid',!report);
    for(const b of document.querySelectorAll('#build,#share,#preview,#route,#links button'))b.disabled=!report;
    $('undo').disabled=!history.length;$('redo').disabled=!redo.length;
    $('ascii').value=text();
    draw();persist();
  }
  function choose(c){
    brush=c;
    for(const b of $('brushes').children)b.setAttribute('aria-pressed',String(b.dataset.symbol===brush));
  }
  function translate(){
    document.documentElement.lang=en?'en':'ru';
    for(const [el,ru] of dictionary)el.textContent=en?english[el.dataset.t]:ru;
    $('lang').textContent=en?'RU':'EN';
    $('shuffle').title=lang('Случайная карта','Randomize maze');
    $('shuffle').setAttribute('aria-label',$('shuffle').title);
    const names=lang(['Стена','Пол','Старт','Ключ','Страж','Выход'],['Wall','Floor','Start','Key','Guard','Exit']);
    $('brushes').replaceChildren();
    brushes.forEach((c,i)=>{
      const button=document.createElement('button'),icon=document.createElement('b');
      button.dataset.symbol=c;
      icon.style.background=c==='.'?'#b5c5c8':colors[c];
      icon.textContent=c;button.append(icon,names[i]);
      button.onclick=()=>choose(c);
      $('brushes').append(button);
    });
    choose(brush);review();
  }
  function push(){
    if(history.at(-1)!==text())history.push(text());
    if(history.length>60)history.shift();
    redo=[];
  }
  function replace(source){
    push();cells=source.split('\n');review();
  }
  function importMap(source){
    try{
      const map=Nightwalk.parse(source);
      replace(map.rows.join('\n'));$('textPanel').open=false;
    }catch(e){toast(explain(e))}
  }
  $('undo').onclick=()=>{
    if(history.length){redo.push(text());cells=history.pop().split('\n');review()}
  };
  $('redo').onclick=()=>{
    if(redo.length){history.push(text());cells=redo.pop().split('\n');review()}
  };
  addEventListener('keydown',e=>{
    if(['INPUT','TEXTAREA'].includes(e.target.tagName))return;
    if((e.ctrlKey||e.metaKey) && ['KeyZ','KeyY'].includes(e.code)){
      e.preventDefault();$(e.shiftKey||e.code==='KeyY'?'redo':'undo').click();
    }
  });
  function paint(x,y,c){
    if(x<=0 || x>=cells[0].length-1 || y<=0 || y>=cells.length-1)return;
    if(c==='S'||c==='X')cells=cells.map(r=>r.replace(c,'.'));
    set(cells,x,y,c);
  }
  let ink;
  function drag(e){
    if(e.pointerId!==paintId)return;
    const rect=canvas.getBoundingClientRect();
    const x=Math.floor((e.clientX-rect.left)*cells[0].length/rect.width);
    const y=Math.floor((e.clientY-rect.top)*cells.length/rect.height);
    const [a,b]=last||[x,y],n=Math.max(1,Math.abs(a-x),Math.abs(b-y));
    if(ink==='#' || ink==='.'){
      for(let i=1;i<=n;i++)paint(Math.round(a+(x-a)*i/n),Math.round(b+(y-b)*i/n),ink);
    }else paint(x,y,ink);
    last=[x,y];draw();
  }
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(paintId!==null)return;
    canvas.setPointerCapture(e.pointerId);
    ink=e.button===2?'.':brush;
    push();paintId=e.pointerId;last=null;drag(e);
  };
  canvas.onpointermove=drag;
  canvas.onlostpointercapture=()=>{paintId=null;review()};
  $('route').onclick=()=>{
    show=!show;$('route').setAttribute('aria-pressed',String(show));draw();
  };
  $('lang').onclick=()=>{en=!en;translate()};
  $('apply').onclick=()=>importMap($('ascii').value);
  $('open').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const input=$('file'),file=input.files[0];input.value='';
    if(!file)return;
    if(file.size>8192)return toast(lang('Максимум 8 КБ','Maximum 8 KB'));
    try{importMap(await file.text())}catch{toast(lang('Ошибка чтения','Could not read file'))}
  };
  function count(){
    $('keyCount').textContent=$('keys').value;
    $('guardCount').textContent=$('guards').value;
    $('loopCount').textContent=$('loops').value+'%';
  }
  for(const id of ['keys','guards','loops'])$(id).oninput=count;
  for(const id of ['gameTitle','author','track'])$(id).onchange=persist;
  function generate(blank=false){
    for(const id of ['width','height']){
      const el=$(id);
      if(!el.value || !el.validity.valid){
        toast(lang('Введи нечётное число от 9 до 49.','Use odd dimensions from 9 to 49.'));
        el.focus();return;
      }
    }
    const settings=values();
    if(blank){
      const w=Number(settings.width),h=Number(settings.height);
      const rows=Array.from({length:h},(_,i)=>!i||i===h-1?'#'.repeat(w):'#'+'.'.repeat(w-2)+'#');
      set(rows,1,1,'S');set(rows,w-2,h-2,'X');set(rows,w>>1,h>>1,'K');
      replace(rows.join('\n'));
    }else replace(MazeKit.generate(settings));
    if(innerWidth<720)$('board').scrollIntoView({block:'start'});
  }
  $('generate').onclick=()=>generate();
  $('blank').onclick=()=>generate(true);
  $('preset').onchange=()=>{
    const selected=presets[$('preset').value];
    if(!selected)return;
    for(const [k,v] of Object.entries(selected))if(k!=='gameTitle')$(k).value=v;
    count();generate();$('preset').value='';
  };
  $('shuffle').onclick=()=>{
    $('seed').value=Math.random().toString(36).slice(2,9).toUpperCase();generate();
  };
  const save=(name,data,type)=>{
    const el=document.createElement('a');
    const url=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));
    el.href=url;el.download=name;document.body.append(el);el.click();el.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  for(const b of $('links').children)b.onclick=()=>{
    if(!report)return;
    const source=text(),fmt=b.dataset.kind;
    const [mime,make]=({
      json:['application/json',()=>JSON.stringify(report,null,2)],
      svg:['image/svg+xml',()=>MazeKit.svg(source,show)],
      tmj:['application/json',()=>JSON.stringify(MazeKit.tiled(source),null,2)],
      csv:['text/csv',()=>MazeKit.csv(source)],
      txt:['text/plain',()=>source]
    })[fmt];
    save('nightwalk.'+fmt,make(),mime);
  };
  $('share').onclick=()=>{
    if(!report)return;
    const link=new URL('https://bodya2sam-ui.github.io/nightwalk/');
    link.hash='map='+btoa(text());
    $('url').value=link.href;
    $('sharing').showModal();$('url').select();
  };
  $('close').onclick=()=>$('sharing').close();
  $('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('url').value);
      $('sharing').close();toast(lang('Ссылка скопирована','Copied link'));
    }catch{$('url').select()}
  };
  let cache;
  async function build(preview) {
    if(!report)return;
    const opts={map:text(),title:$('gameTitle').value,author:$('author').value,music:$('track').checked};
    const target=preview?window.open('about:blank','_blank'):null;
    if(preview && !target)return toast(lang('Разреши открытие вкладок или скачай HTML.','Allow pop-ups or download the HTML game.'));
    try{
      if(target)target.opener=null;
      $('build').disabled=$('preview').disabled=true;
      toast(lang('Собираю игру…','Building game…'));
      cache??=await NightwalkPack.load();
      const html=NightwalkPack.build(cache,opts);
      if(target){
        const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
        target.location.replace(url);
        setTimeout(()=>URL.revokeObjectURL(url),300000);
        $('status').textContent='';
      }else{
        save('index.html',html,'text/html');
        toast(lang('Готово · один HTML-файл','Ready · one HTML file'));
      }
    }catch(e){
      target?.close();
      toast(location.protocol==='file:'?lang('Открой студию через HTTP или скачай офлайн-версию.','Serve the studio over HTTP or use the offline edition.'):
        lang('Сборка не удалась: ','Build failed: ')+e.message);
    }finally{$('build').disabled=$('preview').disabled=!report}
  }
  $('preview').onclick=()=>build(true);
  $('build').onclick=()=>build(false);
  for(const id of fields)if(preferences.config?.[id]!==undefined)$(id).value=preferences.config[id];
  $('track').checked=preferences.music!==false;
  if(en && !preferences.config)$('gameTitle').value='Night Shift';
  if(window.NIGHTWALK_SOURCES)$('home').href='https://bodya2sam-ui.github.io/nightwalk/';
  if(example)for(const [k,v] of Object.entries(example))$(k).value=v;
  try{
    const hash=location.hash;
    const source=hash.startsWith('#map=') && hash.length<6000?atob(hash.slice(5)):(example?null:preferences.map);
    cells=Nightwalk.parse(source||MazeKit.generate(values())).rows;
  }catch{cells=MazeKit.generate().split('\n')}
  count();translate();
  addEventListener('resize',draw);
})();
