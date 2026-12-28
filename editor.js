'use strict';

/** Local-only map editing. Shared maps are plain level data in the URL fragment. */
function createWorkshop({play,read,write,back}) {
  const $=id=>document.getElementById(id);
  const dialog=$('workshop'), canvas=$('grid'), g=canvas.getContext('2d');
  const brushes={
    '#':['Стена','#678690'], '.':['Пол','#26363d'], K:['Ключ','#ffce66'],
    S:['Старт','#addefd'], X:['Выход','#65dfb3'], H:['Страж','#ff784e']
  };
  let rows=[],history=[],brush='#',drawing=false,base='',draftKey='',last=null;
  const text=()=>rows.join('\n');
  function notice(value,bad=false) {
    $('notice').textContent=value;
    $('notice').classList.toggle('bad',bad);
  }
  function valid(source) {
    try {
      const s=Nightwalk.parse(source);
      notice(s.w+' × '+s.rows.length+'   ·   Ключи: '+s.total+'   ·   Стражи: '+s.hunters.length);
      return true;
    }catch(e){notice(e.message,true);return false}
  }
  function draw() {
    const q=42, w=rows[0].length, h=rows.length;
    if (canvas.width!==q*w || canvas.height!==q*h) {
      canvas.width=q*w;
      canvas.height=q*h;
    }
    g.textAlign='center';g.textBaseline='middle';g.font='bold 24px monospace';
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
      g.fillStyle=brushes[v][1];
      g.fillRect(x*q+1,y*q+1,q-2,q-2);
      if(!'#.'.includes(v)){
        g.fillStyle='#0b1115';
        g.fillText(v,(x+.5)*q,(y+.5)*q);
      }
    }));
  }
  function refresh() {
    draw();
    $('map').value=text();
    $('copy').hidden=true;
    $('undo').disabled=!history.length;
    if(valid(text())) write(draftKey,text());
  }
  function remember(){
    if(history.at(-1)!==text()) history.push(text());
    if(history.length>50) history.shift();
  }
  function replace(source) {
    if(!valid(source))return false;
    remember();
    rows=source.trim().split(/\r?\n/);
    refresh();return true;
  }
  function apply() {
    return $('map').value===text()?valid(text()):replace($('map').value);
  }
  function paint(x,y) {
    if(x<1 || y<1 || x>=rows[0].length-1 || y>=rows.length-1)return;
    if(rows[y][x]===brush)return;
    if(brush==='X' || brush==='S')rows=rows.map(row=>row.replace(brush,'.'));
    rows[y]=rows[y].slice(0,x)+brush+rows[y].slice(x+1);
  }
  function drag(e) {
    if(!drawing)return;
    const box=canvas.getBoundingClientRect();
    const x=Math.floor((e.clientX-box.left)*rows[0].length/box.width);
    const y=Math.floor((e.clientY-box.top)*rows.length/box.height);
    const [a,b]=last||[x,y],count=Math.max(Math.abs(x-a),Math.abs(y-b),1);
    if(brush==='#' || brush==='.') {
      for(let i=1;i<=count;i++)paint(Math.round(a+(x-a)*i/count),Math.round(b+(y-b)*i/count));
    }else paint(x,y);
    last=[x,y];
    draw();
  }
  canvas.onpointerdown=e=>{
    if(drawing || e.button!==0)return;
    if($('map').value!==text() && !apply())return;
    canvas.setPointerCapture(e.pointerId);
    remember();drawing=true;last=null;drag(e);
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))drag(e)};
  canvas.onlostpointercapture=()=>{drawing=false;refresh()};
  for(const [symbol,[label,color]] of Object.entries(brushes)) {
    const button=document.createElement('button'), code=document.createElement('b');
    code.textContent=symbol;code.style.color=symbol==='.'?'white':color;
    button.append(code,label);
    button.setAttribute('aria-pressed',String(symbol===brush));
    button.onclick=()=>{
      brush=symbol;
      for(const el of $('brushes').children) el.setAttribute('aria-pressed',String(el===button));
    };
    $('brushes').append(button);
  }
  $('undo').onclick=()=>{
    if(!history.length)return;
    rows=history.pop().split('\n');refresh();
  };
  $('restore').onclick=()=>replace(base);
  $('clear').onclick=()=>replace([
    '#############','#S.........X#','#...........#','#...........#',
    '#.....K.....#','#...........#','#...........#','#...........#','#############'
  ].join('\n'));
  $('apply').onclick=()=>{if(apply())$('source').open=false};
  $('load').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const file=$('file').files[0];if(!file)return;
    $('file').value='';
    try{
      if(file.size>8192)throw Error('Файл больше 8 КБ.');
      const data=await file.text();
      if(dialog.open)replace(data);
    }catch(e){notice(e.message,true)}
  };
  $('save').onclick=()=>{
    if(!apply())return;
    const a=document.createElement('a');
    a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(text());
    a.download='nightwalk.txt';a.click();
  };
  $('share').onclick=async()=>{
    if(!apply())return;
    if(location.protocol==='file:'){notice('Для передачи офлайн-карты используй TXT.');return}
    const url=location.href.split('#')[0]+'#map='+btoa(text());
    $('copy').value=url;$('copy').hidden=false;
    try{
      await navigator.clipboard.writeText(url);
      notice('Ссылка скопирована. Карта хранится в самой ссылке.');
    }catch{
      $('copy').select();notice('Скопируй выделенную ссылку.');
    }
  };
  $('test').onclick=()=>{
    if(!apply())return;
    dialog.close();play(text());
  };
  dialog.oncancel=e=>{e.preventDefault();$('closeEditor').click()};
  $('closeEditor').onclick=()=>{dialog.close();back()};
  return function open(source,index,resume=false){
    if(!resume || !rows.length) {
      draftKey='draft-'+index;
      base=source;history=[];
      const draft=read(draftKey,'');
      rows=(draft && valid(draft)?draft:source).split('\n');
    }
    $('source').open=false;
    dialog.showModal();
    refresh();
  };
}
