'use strict';
const $=id=>document.getElementById(id),canvas=$('screen'),g=canvas.getContext('2d'),dialog=$('editor'),mapBox=$('map');
let source=mapBox.value,s=Nightwalk.parse(source),last=0,drag=null,flash=0;
const held=new Set(),depth=new Float32Array(800);
function restart(){s=Nightwalk.parse(source);held.clear();flash=0}
$('reset').onclick=restart;
$('edit').onclick=()=>{held.clear();mapBox.value=source;$('error').textContent='';dialog.showModal()};
$('cancel').onclick=()=>dialog.close();
function valid(){try{Nightwalk.parse(mapBox.value);return true}catch(e){$('error').textContent=e.message;return false}}
$('play').onclick=()=>{if(valid()){source=mapBox.value;restart();dialog.close()}};
$('save').onclick=()=>{if(valid()){const a=document.createElement('a');a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(mapBox.value);a.download='level.txt';a.click()}};
onkeydown=e=>{if(!dialog.open&&/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code)){held.add(e.code);e.preventDefault()}};
onkeyup=e=>held.delete(e.code);
onblur=()=>{held.clear();drag=null};
for(const [code,label] of Object.entries({ArrowLeft:'↶',KeyA:'←',KeyW:'↑',KeyS:'↓',KeyD:'→',ArrowRight:'↷'})){
  const b=document.createElement('button');b.textContent=label;$('pad').append(b);
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(code)};
  b.onlostpointercapture=()=>held.delete(code);
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
canvas.onpointermove=e=>{if(drag!==null&&!s.won){s.a+=(e.clientX-drag)*3/canvas.clientWidth;drag=e.clientX}};
canvas.onlostpointercapture=()=>drag=null;
const bg=g.createLinearGradient(0,0,0,450);
['#304047','#080f16','#05080c','#14242b','#3c5154'].forEach((c,i)=>bg.addColorStop(i/4,c));
const shade=g.createRadialGradient(400,225,90,400,225,470);
shade.addColorStop(0,'#0000');shade.addColorStop(1,'#010408dc');
function draw(now){
  g.fillStyle=bg;g.fillRect(0,0,800,450);
  const c=Math.cos(s.a),b=Math.sin(s.a);
  for(let z=20;z<230;z*=1.33){g.fillStyle='#03091266';g.fillRect(0,225+z,800,1)}
  for(let x=0;x<800;x+=2){
    const camera=(x-400)/510;
    const {t,u,vertical,x:i,y:j}=Nightwalk.ray(s,c-b*camera,b+c*camera);
    depth[x]=depth[x+1]=t;
    const h=510/t,top=225-h/2,edge=u<.035||u>.965;
    const light=(vertical?.72:1)*Math.max(.09,1/(1+.16*t*t))*(1-.42*camera*camera);
    const panel=(i+j)%4===0;
    function strip(y,height,color){g.fillStyle=color;g.fillRect(x,top+y*h,2,height*h+.6)}
    g.globalAlpha=light;
    strip(0,1,edge?'#20343b':panel?'#39616b':'#82979a');
    strip(.04,.07,'#23383d');strip(.85,.15,'#13242b');strip(.7,.035,'#174349');
    if(panel&&!edge)for(let k=0;k<6;k++)strip(.24+k*.065,.021,'#183944');
    g.globalAlpha=Math.sqrt(light);
    if(u>.12&&u<.88)strip(.065,.015,panel?'#ffab67':'#9bffed');
    strip(.855,.008,'#4c9894');
    g.globalAlpha=1;
  }
  const sprites=[];
  s.rows.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(!'KX'.includes(v))return;
    const dx=x+.5-s.x,dy=y+.5-s.y,t=c*dx+b*dy;
    if(t>.12)sprites.push({t,v,x:400+510*(c*dy-b*dx)/t});
  }));
  for(const {x,t,v} of sprites.sort((a,b)=>b.t-a.t)){
    const size=510/t,key=v==='K',r=size*(key?.16:.29);
    if(x+r<0||x-r>800)continue;
    g.save();g.beginPath();
    for(let i=Math.max(0,Math.floor(x-r));i<Math.min(800,x+r);i++)if(depth[i]>t)g.rect(i,0,1,450);
    g.clip();g.translate(x,225+(key?Math.sin(now/350)*size*.024:0));g.scale(size,size);
    g.strokeStyle=g.fillStyle=g.shadowColor=key?'#ffbd51':'#68ffb9';g.shadowBlur=14;g.lineWidth=.022;
    if(key){
      g.beginPath();g.arc(0,-.06,.048,0,Math.PI*2);g.stroke();g.fillRect(-.012,-.012,.024,.13);g.fillRect(0,.093,.055,.025);g.fillRect(0,.05,.042,.018);
    }else{
      g.strokeRect(-.22,-.38,.44,.85);g.textAlign='center';g.font='bold 0.085px sans-serif';g.fillText('EXIT',0,0);
    }
    g.restore();
  }
  g.fillStyle=shade;g.fillRect(0,0,800,450);
  $('status').textContent='Ключи  '+s.keys+' / '+s.total;
  const msg=s.won?'Ты выбрался!':now<flash?'Ключ подобран':Nightwalk.tile(s,s.x,s.y)==='X'?'Нужны все ключи':s.keys===s.total?'Найди выход':'';
  $('hint').textContent=msg;$('hint').hidden=!msg;
}
function frame(now){
  const h=k=>Number(held.has(k));
  if(!dialog.open){
    const result=Nightwalk.move(s,(h('KeyW')||h('ArrowUp'))-(h('KeyS')||h('ArrowDown')),h('KeyD')-h('KeyA'),h('ArrowRight')-h('ArrowLeft'),(now-last)/1000);
    if(result==='key')flash=now+850;
    draw(now);
  }
  last=now;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
