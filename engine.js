'use strict';

/** Grid simulation. No DOM, time source, random numbers or rendering dependencies. */
const Nightwalk = (() => {
  const levels = [
    {
      name: 'Галерея', hint: 'Найди три ключа и доберись до зелёного выхода.',
      map: [
        '###############',
        '#S....K...#...#',
        '#.###.###.#.#X#',
        '#...#...#...#.#',
        '###.###.#####.#',
        '#...#...#.....#',
        '#.###.#.#.###.#',
        '#K....#..H#K..#',
        '###############'
      ]
    },
    {
      name: 'Служебный этаж', hint: 'За углом можно уйти от погони. Бег выдаёт твою позицию.',
      map: [
        '###################',
        '#K....#.....#....X#',
        '###.#.#.###.#.###.#',
        '#...#...#K#...#...#',
        '#.#.###.#.###.#.#.#',
        '#.#...#...H...#.#K#',
        '#.###.#####.###.###',
        '#...#.....#...#...#',
        '###.#.###.#.#.###.#',
        '#S....#...#.#....K#',
        '###################'
      ]
    },
    {
      name: 'Паркинг', hint: 'Последний рейс. Пять ключей, два стража и один выезд.',
      map: [
        '#######################',
        '#..K...#.....#....#..X#',
        '#.###..#.###.#.##.#.#.#',
        '#...#....#K..#....#.#.#',
        '###.####.###.#.####.#.#',
        '#...#..H....H..#....#K#',
        '#.#.#.##.#####.#.####.#',
        '#.#...#..#.....#...#..#',
        '#.#####.##.###.###.#.##',
        '#K....#....#...#K....##',
        '###.#.####.#.###.###..#',
        '#S..#......#.........##',
        '#######################'
      ]
    }
  ];
  const dirs = [[1,0], [-1,0], [0,1], [0,-1]];
  const tile = (s,x,y) => s.rows[Math.floor(y)]?.[Math.floor(x)] ?? '#';
  const id = (s,p) => Math.floor(p.y) * s.w + Math.floor(p.x);
  const center = (s,i) => ({x:i % s.w + .5, y:Math.floor(i/s.w) + .5});
  const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

  // Breadth-first search also validates reachability before a level is playable.
  function path(s, from, to) {
    const prev = new Int32Array(s.w*s.rows.length).fill(-1), q = [from];
    prev[from] = from;
    for (const i of q) {
      if (i === to) break;
      for (const j of [i+1,i-1,i+s.w,i-s.w]) {
        if (prev[j] !== -1 || s.rows[Math.floor(j/s.w)][j%s.w] === '#') continue;
        prev[j] = i;
        q.push(j);
      }
    }
    if (to === undefined) return q;
    if (prev[to] < 0) return [];
    const result = [];
    for (let i=to; i!==from; i=prev[i]) result.push(i);
    return result.reverse();
  }

  function parse(source) {
    const rows = source.trim().split(/\r?\n/), w = rows[0].length, h = rows.length;
    if (w<5 || h<5 || w>64 || h>64 || rows.some(r=>r.length!==w))
      throw Error('Нужен прямоугольник от 5×5 до 64×64.');
    const cells = rows.join('');
    if (/[^#.SKXH]/.test(cells)) throw Error('Допустимые символы: # . S K X H');
    if (rows.some((r,i)=>i===0 || i===h-1 ? /[^#]/.test(r) : r[0]!=='#' || r[w-1]!=='#'))
      throw Error('По краям нужны сплошные стены.');
    for (const c of 'SX') if (cells.split(c).length!==2)
      throw Error('Нужен ровно один старт S и один выход X.');
    if (!cells.includes('K')) throw Error('Добавь хотя бы один ключ K.');
    if (cells.split('H').length>9) throw Error('Максимум восемь стражей.');
    const s = {rows,w,keys:0,total:0,won:false,items:[],hunters:[],time:0,grace:0,caught:0,energy:1};
    const start = cells.indexOf('S'), open = new Set(path(s,start));
    for (let i=0; i<cells.length; i++) {
      const type = cells[i];
      if (!'KXH'.includes(type)) continue;
      if (!open.has(i)) throw Error('Стены перекрывают путь к объекту в строке '+(1+Math.floor(i/w))+'.');
      const p = center(s,i);
      if (type==='H') {
        s.hunters.push({...p,home:i,route:[],target:-1,memory:0});
      } else {
        s.items.push({...p,type});
        if (type==='K') s.total++;
      }
    }
    Object.assign(s,center(s,start));
    const [dx,dy] = dirs.find(([x,y])=>tile(s,s.x+x,s.y+y)!=='#');
    s.a = Math.atan2(dy,dx);
    s.spawn = {x:s.x,y:s.y,a:s.a};
    return s;
  }

  // The ray direction need not be normalized. t is the parameter in p + t * d.
  function ray(s,dx,dy) {
    if ((!dx && !dy) || !Number.isFinite(dx) || !Number.isFinite(dy))
      throw RangeError('Expected a finite, nonzero ray');
    let x=Math.floor(s.x), y=Math.floor(s.y), t, vertical;
    const ix=dx<0?-1:1, iy=dy<0?-1:1, ux=1/Math.abs(dx), uy=1/Math.abs(dy);
    let tx=(dx<0?s.x-x:x+1-s.x)*ux, ty=(dy<0?s.y-y:y+1-s.y)*uy;
    do {
      vertical=tx<ty;
      if (vertical) { t=tx; tx+=ux; x+=ix; }
      else { t=ty; ty+=uy; y+=iy; }
    } while (s.rows[y][x]!=='#');
    const u=vertical?s.y+t*dy:s.x+t*dx;
    return {t,u:u-Math.floor(u),vertical,x,y};
  }

  function move(s,forward,side,turn,seconds,sprint=false) {
    if (s.won) return;
    const dt=Math.min(.05,Math.max(0,seconds));
    s.a+=turn*dt*2.35;
    const c=Math.cos(s.a), b=Math.sin(s.a);
    const k=dt*(sprint?3.55:2.6)/Math.max(1,Math.hypot(forward,side));
    const free=(x,y)=>[-.19,.19].every(i=>[-.19,.19].every(j=>tile(s,x+i,y+j)!=='#'));
    const x=s.x+(forward*c-side*b)*k, y=s.y+(forward*b+side*c)*k;
    if (free(x,s.y)) s.x=x;
    if (free(s.x,y)) s.y=y;
    const t=tile(s,s.x,s.y);
    if (t==='K') {
      const i=Math.floor(s.y), j=Math.floor(s.x), r=s.rows[i];
      s.rows[i]=r.slice(0,j)+'.'+r.slice(j+1);
      s.items=s.items.filter(p=>id(s,p)!==id(s,s));
      s.keys++;
      return 'key';
    }
    if (t==='X') {
      s.won=s.keys===s.total;
      return s.won?'win':'locked';
    }
  }

  function sees(s,h) {
    return distance(s,h)<.01 || ray(s,h.x-s.x,h.y-s.y).t>=1;
  }

  // Guards track the last seen/heard tile. Replan at centers to avoid cutting corners.
  function pursue(s,h,dt,pace) {
    const d=distance(s,h);
    const detected=(d<6 && sees(s,h)) || (s.running && d<4.5);
    h.memory=Math.max(0,h.memory-dt);
    if (detected) {
      h.memory=3.4;
      h.goal=id(s,s);
    }
    const target=h.memory ? h.goal : h.home;
    if (h.target!==target && h.route.length>1) h.route.length=1;
    if (h.route.length===0 || (h.target!==target && distance(h,center(s,id(s,h)))<.015)) {
      if (h.target!==target || id(s,h)!==target) {
        h.route=path(s,id(s,h),target);
        h.target=target;
      }
    }
    const point=h.route.length ? center(s,h.route[0]) : (detected && sees(s,h) ? s : center(s,target));
    const len=distance(h,point), step=Math.min(len,dt*pace*(h.memory?1:.65));
    if (len>0) {
      h.x+=(point.x-h.x)*step/len;
      h.y+=(point.y-h.y)*step/len;
    }
    if (len<=step) h.route.shift();
    if (h.target!==target && len<=step) h.route=[];
  }

  function step(s,input,seconds,pace=1.15) {
    if (s.won) return;
    const dt=Math.min(.05,Math.max(0,seconds));
    s.time+=dt;
    s.grace=Math.max(0,s.grace-dt);
    const {forward=0,side=0,turn=0,run=false}=input;
    if (!run || s.energy>.32) s.tired=false;
    s.running=!!(run && !s.tired && (side || forward));
    s.energy=Math.max(0,Math.min(1,s.energy+dt*(s.running?-.32:.19)));
    if (!s.energy) s.tired=true;
    const event=move(s,forward,side,turn,dt,s.running);
    if (!pace || s.won || s.grace || (!s.keys && s.time<15)) return event;
    for (const h of s.hunters) {
      pursue(s,h,dt,pace);
      if (distance(s,h)<.38 && sees(s,h)) {
        s.caught++;
        s.time+=5;
        s.grace=3;
        Object.assign(s,s.spawn);
        for (const enemy of s.hunters)
          Object.assign(enemy,center(s,enemy.home),{memory:0,route:[],target:-1});
        return 'caught';
      }
    }
    return event;
  }
  return {levels,parse,move,ray,tile,path,step,sees};
})();
if (typeof module!=='undefined') module.exports=Nightwalk;
