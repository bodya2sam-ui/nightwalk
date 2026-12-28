'use strict';
const Nightwalk = (() => {
  const directions = [[1,0],[-1,0],[0,1],[0,-1]];
  function parse(source) {
    const rows=source.trim().split(/\r?\n/), w=rows[0].length,h=rows.length;
    if(w<5||h<5||w>64||h>64||rows.some(r=>r.length!==w))
      throw Error('Нужен прямоугольник от 5×5 до 64×64.');
    const cells=rows.join('');
    if(/[^#.SKX]/.test(cells)||rows.some((r,i)=>i===0||i===h-1?/[^#]/.test(r):r[0]!=='#'||r[w-1]!=='#'))
      throw Error('Проверь символы и окружи карту стенами #.');
    for(const c of 'SX') if(cells.split(c).length!==2) throw Error('Нужны один старт S и один выход X.');
    if(!cells.includes('K')) throw Error('Добавь хотя бы один ключ K.');
    const start=cells.indexOf('S'), seen=new Set([start]);
    for(const i of seen) for(const j of [i+1,i-1,i+w,i-w])
      if(cells[j]!=='#') seen.add(j);
    if([...cells].some((c,i)=>'XK'.includes(c)&&!seen.has(i))) throw Error('Ключ или выход отрезан стеной.');
    const x=start%w,y=Math.floor(start/w);
    const [dx,dy]=directions.find(([a,b])=>rows[y+b][x+a]!=='#');
    return {rows,w,x:x+.5,y:y+.5,a:Math.atan2(dy,dx),keys:0,total:cells.split('K').length-1,won:false};
  }
  function tile(s,x,y){return s.rows[Math.floor(y)]?.[Math.floor(x)]??'#'}
  function move(s,forward,side,turn,seconds){
    if(s.won)return;
    const dt=Math.min(.05,Math.max(0,seconds));
    s.a+=turn*dt*2.35;
    const c=Math.cos(s.a),b=Math.sin(s.a),k=dt*2.6/Math.max(1,Math.hypot(forward,side));
    function free(x,y){return [-.19,.19].every(i=>[-.19,.19].every(j=>tile(s,x+i,y+j)!=='#'))}
    const x=s.x+(forward*c-side*b)*k,y=s.y+(forward*b+side*c)*k;
    if(free(x,s.y))s.x=x;
    if(free(s.x,y))s.y=y;
    const t=tile(s,s.x,s.y);
    if(t==='K'){
      const i=Math.floor(s.y),j=Math.floor(s.x),r=s.rows[i];
      s.rows[i]=r.slice(0,j)+'.'+r.slice(j+1);s.keys++;return 'key';
    }
    if(t==='X'){s.won=s.keys===s.total;return s.won?'win':'locked'}
  }
  // Grid DDA. Direction is a camera-plane ray, so t is perpendicular depth.
  function ray(s,dx,dy){
    let x=Math.floor(s.x),y=Math.floor(s.y),t,vertical;
    const ix=dx<0?-1:1,iy=dy<0?-1:1,ux=1/Math.abs(dx),uy=1/Math.abs(dy);
    let tx=(dx<0?s.x-x:x+1-s.x)*ux,ty=(dy<0?s.y-y:y+1-s.y)*uy;
    do{
      vertical=tx<ty;
      if(vertical){t=tx;tx+=ux;x+=ix}else{t=ty;ty+=uy;y+=iy}
    }while(s.rows[y][x]!=='#');
    const u=vertical?s.y+t*dy:s.x+t*dx;
    return {t,u:u-Math.floor(u),vertical,x,y};
  }
  return {parse,move,ray,tile};
})();
if(typeof module!=='undefined')module.exports=Nightwalk;
