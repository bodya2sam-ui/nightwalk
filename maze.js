'use strict';
/**
 * Nightwalk map toolkit. Shared by the browser, the Node CLI and tests.
 * IDs are row-major. All distances are four-way grid steps, not seconds.
 */
const MazeKit = (() => {
  const N=typeof module==='object' && module.exports?require('./engine.js'):Nightwalk;
  const bounded=(v,a,b)=>Math.max(a,Math.min(b,Math.floor(Number(v)||0)));
  function randomSource(seed) {
    let state=2166136261;
    for(const char of String(seed))state=Math.imul(state^char.codePointAt(0),16777619);
    return n=>{
      state=(Math.imul(1664525,state)+1013904223)>>>0;
      return Math.floor(n*state/4294967296);
    };
  }

  // Compute one distance field from each point of interest, reusing it for every destination.
  function field(cells,w,start) {
    const distance=new Int32Array(cells.length).fill(-1);
    const parent=new Int32Array(cells.length).fill(-1);
    const order=[start];
    distance[start]=0;
    for(const p of order)for(const q of [p+1,p-1,p+w,p-w]){
      if(distance[q]!==-1 || cells[q]==='#')continue;
      distance[q]=distance[p]+1;
      parent[q]=p;
      order.push(q);
    }
    return {distance,parent,order};
  }

  function generate({seed='23:47',width=21,height=15,loops=18,keys=3,guards=1}={}) {
    const rand=randomSource(seed);
    const w=bounded(width,9,49)|1,h=bounded(height,9,49)|1;
    const cells=Array(w*h).fill('#'),start=w+1,stack=[start];
    const steps=[1,-1,w,-w];
    cells[start]='.';
    // Randomized depth-first carving. The outer ring never changes.
    while(stack.length) {
      const p=stack[stack.length-1],x=p%w,y=Math.floor(p/w);
      const dirs=steps.filter(d=>{
        if((d===1 && x>=w-2)||(d===-1 && x<=2)||(d===w && y>=h-2)||(d===-w && y<=2))return false;
        return cells[p+2*d]==='#';
      });
      if(!dirs.length){stack.pop();continue}
      const d=dirs[rand(dirs.length)];
      cells[p+d]=cells[p+2*d]='.';
      stack.push(p+2*d);
    }
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      if(cells[i]==='#' && (x+y)%2===1 && rand(100)<bounded(loops,0,100))cells[i]='.';
    }
    const from=field(cells,w,start),exit=from.order.at(-1);
    cells[start]='S';cells[exit]='X';
    // Farthest-point sampling keeps keys out of the same corridor cluster.
    const nearest=from.distance.slice();
    let last=exit;
    for(let k=0;k<bounded(keys,1,10);k++){
      const distances=field(cells,w,last).distance;
      let best=-1;
      for(const i of from.order){
        nearest[i]=Math.min(nearest[i],distances[i]);
        if(cells[i]==='.' && (best<0 || nearest[i]>nearest[best]))best=i;
      }
      last=best;cells[best]='K';
    }
    const candidates=from.order.filter(i=>cells[i]==='.');
    candidates.sort((a,b)=>from.distance[b]-from.distance[a]);
    for(let k=0;k<bounded(guards,0,8);k++){
      const index=rand(Math.ceil(candidates.length*.7));
      cells[candidates.splice(index,1)[0]]='H';
    }
    return Array.from({length:h},(_,i)=>cells.slice(i*w,i*w+w).join('')).join('\n');
  }

  // Held-Karp on a graph of start, keys and exit. Locked exits are traversable in Nightwalk.
  function itinerary(points,fields) {
    const count=points.length-2,full=(1<<count)-1;
    const memo=new Map(),next=new Map();
    function visit(last,mask){
      const tag=mask*16+last;
      if(!mask)return fields[last].distance[points.at(-1)];
      if(memo.has(tag))return memo.get(tag);
      let best=Infinity;
      for(let i=0;i<count;i++)if(mask&(1<<i)){
        const val=fields[last].distance[points[i+1]]+visit(i+1,mask^(1<<i));
        if(val<best){best=val;next.set(tag,i)}
      }
      memo.set(tag,best);
      return best;
    }
    visit(0,full);
    const result=[0];
    let mask=full;
    while(mask){
      const i=next.get(mask*16+result.at(-1));
      result.push(i+1);mask^=1<<i;
    }
    result.push(count+1);
    return result;
  }
  function analyze(source) {
    const state=N.parse(source),{w,rows}=state,cells=rows.join(''),start=cells.indexOf('S'),exit=cells.indexOf('X');
    const keys=[],isolated=[],deadEnds=[],guards=[];
    const origin=field(cells,w,start);
    for(let p=0;p<cells.length;p++){
      if(cells[p]==='#')continue;
      if(cells[p]==='K')keys.push(p);
      if(cells[p]==='H')guards.push(p);
      if(origin.distance[p]===-1)isolated.push(p);
      else if([1,-1,w,-w].filter(d=>cells[p+d]!=='#').length===1)deadEnds.push(p);
    }
    const route=[start],exact=keys.length<=10;
    if(exact){
      const points=[start,...keys,exit];
      const fields=points.map(p=>p===start?origin:field(cells,w,p));
      const order=itinerary(points,fields);
      for(let i=1;i<order.length;i++){
        const end=points[order[i]],parent=fields[order[i]].parent;
        while(route.at(-1)!==end)route.push(parent[route.at(-1)]);
      }
    }else{
      // Bound work even with thousands of keys: traverse the BFS tree and return to start.
      const stack=[start],seen=new Set(stack);
      while(stack.length){
        const p=stack.at(-1);
        const q=[p+1,p-1,p+w,p-w].find(i=>origin.parent[i]===p && !seen.has(i));
        if(q===undefined){stack.pop();if(stack.length)route.push(stack.at(-1))}
        else{stack.push(q);seen.add(q);route.push(q)}
      }
      route.push(...N.path(state,start,exit));
    }
    const pickupOrder=[...new Set(route.filter(i=>cells[i]==='K'))];
    return {width:w,height:rows.length,rows,start,exit,keys,guards,exact,route,
      steps:route.length-1,pickupOrder,deadEnds,isolated,reachable:origin.order.length};
  }

  function csv(source) {
    return N.parse(source).rows.map(row=>[...row].map(c=>c==='#'?1:0).join(',')).join('\n');
  }
  function svg(source,solution=false) {
    const {width:w,height:h,rows,route}=analyze(source);
    let body='';
    rows.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(c==='#')body+='<rect x="'+x*32+'" y="'+y*32+'" width="32" height="32" fill="#172732"/>';
    }));
    if(solution)body+='<polyline points="'+route.map(i=>(i%w*32+16)+','+(Math.floor(i/w)*32+16)).join(' ')+
      '" fill="none" stroke="#ee5829" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
    rows.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(!'SKHX'.includes(c))return;
      body+='<circle cx="'+(x*32+16)+'" cy="'+(y*32+16)+'" r="13" fill="'+
        ({S:'#72c4fb',K:'#ffcf48',H:'#ff8261',X:'#64deaf'})[c]+'"/>'+
        '<text x="'+(x*32+16)+'" y="'+(y*32+22)+'" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold">'+c+'</text>';
    }));
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w*32+'" height="'+h*32+'" viewBox="0 0 '+w*32+' '+h*32+'"><rect width="100%" height="100%" fill="white"/>'+body+'</svg>';
  }

  // Object layers avoid external tileset or image dependencies in Tiled.
  function tiled(source) {
    const {rows,w}=N.parse(source);
    const layer=(id,name,color)=>({id,name,color,type:'objectgroup',draworder:'topdown',objects:[],opacity:1,visible:true,x:0,y:0});
    const walls=layer(1,'Collisions','#4685ad'),entities=layer(2,'Spawns','#f77d32');
    let id=1;
    rows.forEach((row,y)=>{
      for(const run of row.matchAll(/#+/g))walls.objects.push({id:id++,name:'Wall',type:'Wall',x:run.index*32,y:y*32,width:run[0].length*32,height:32,visible:true,rotation:0});
      [...row].forEach((c,x)=>{
        if(!'SKHX'.includes(c))return;
        const type=({S:'Player',K:'Key',H:'Guard',X:'Exit'})[c];
        entities.objects.push({id:id++,name:type,type,x:x*32+16,y:y*32+16,point:true,width:0,height:0,visible:true,rotation:0});
      });
    });
    return {type:'map',version:'1.10',orientation:'orthogonal',renderorder:'right-down',infinite:false,
      width:w,height:rows.length,tilewidth:32,tileheight:32,layers:[walls,entities],tilesets:[],nextobjectid:id,nextlayerid:3};
  }
  return {generate,analyze,csv,svg,tiled};
})();
if(typeof module!=='undefined')module.exports=MazeKit;
