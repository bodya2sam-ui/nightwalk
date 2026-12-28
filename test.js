'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const N = require('./engine.js');
const load = i => N.parse(N.levels[i].map.join('\n'));
const at = (s,p) => Math.floor(p.y)*s.w+Math.floor(p.x);

function walkTo(s,goal) {
  const route = N.path(s,at(s,s),goal);
  assert.ok(route.length,'target is reachable');
  for (const i of route) {
    const x=i%s.w+.5,y=Math.floor(i/s.w)+.5;
    s.a=Math.atan2(y-s.y,x-s.x);
    for (let j=0;j<10;j++) N.step(s,{forward:1},.1/2.6,0);
    assert.equal(at(s,s),i);
  }
}

for (const [i,level] of N.levels.entries()) {
  test(level.name+': collect every key and walk through the exit',()=>{
    const s=load(i);
    assert.equal(s.total,i+3);
    for (const k of s.items.filter(p=>p.type==='K')) walkTo(s,at(s,k));
    assert.equal(s.keys,s.total);
    assert.equal(s.items.length,1);
    walkTo(s,at(s,s.items[0]));
    assert.ok(s.won);
    const before={...s};
    N.step(s,{forward:1},.05);
    assert.deepEqual(s,before);
  });
}

test('classic TXT maps and CRLF imports need no migration',()=>{
  const s=N.parse('#####\r\n#SXK#\r\n#...#\r\n#...#\r\n#####\r\n');
  assert.equal(s.hunters.length,0);
  walkTo(s,7);
  assert.equal(N.move(s,0,0,0,0),'locked');
  assert.equal(s.won,false);
  walkTo(s,8);
  walkTo(s,7);
  assert.equal(s.won,true);
});
test('original route, collision, axis-aligned rays and invalid direction',()=>{
  const s=load(0);
  assert.equal(N.ray(s,1,0).t,8.5);
  assert.equal(N.ray(s,0,-1).t,.5);
  assert.throws(()=>N.ray(s,0,0),RangeError);
  for (let i=0;i<50;i++) N.move(s,-1,0,0,10);
  assert.ok(s.x>=1.19 && s.x<1.33);
  const p=load(0);
  for (const d of 'RRRRRLLLLLDDRRDDLLDDRRRRUURRDDRRUURRRRDDLLRRUUUUU') {
    p.a='RDLU'.indexOf(d)*Math.PI/2;
    for (let i=0;i<10;i++) N.move(p,1,0,0,.1/2.6);
  }
  assert.ok(p.won);
});
test('invalid dimensions, unknown tiles, borders, required items and isolated rooms',()=>{
  const good=N.levels[0].map.join('\n');
  for(const bad of ['',good.slice(1),good.replace('#','.'),good.replace('S','!'),
    good.replace('S','.'),good.replace('K','X'),good.replaceAll('K','.'),
    '#######\n#S.#KX#\n#######\n#.....#\n#######',good.replaceAll('.','H')])
    assert.throws(()=>N.parse(bad));
});
test('no diagonal speed boost or permanent sprint',()=>{
  const s=load(0);
  N.move(s,1,1,0,.05);
  assert.ok(Math.abs(Math.hypot(s.x-1.5,s.y-1.5)-.13)<1e-8);
  for(let i=0;i<65;i++) N.step(s,{forward:1,run:true},.05,0);
  assert.equal(s.running,false);
  for(let i=0;i<120;i++) N.step(s,{},.05,0);
  assert.equal(s.energy,1);
});
test('first key activates the guard, respawn keeps keys and gives grace',()=>{
  const s=N.parse('#######\n#SK.HX#\n#.....#\n#.....#\n#######');
  walkTo(s,9);
  for(let i=0;i<80 && !s.caught;i++) N.step(s,{},.05);
  assert.equal(s.caught,1);
  assert.equal(s.keys,1);
  assert.equal(s.x,s.spawn.x);
  assert.equal(s.grace,3);
  assert.ok(s.time>5);
});
test('a wall blocks sight; running can alert a guard behind it',()=>{
  const s=N.parse('#######\n#S#H.X#\n#.#...#\n#..K..#\n#######');
  s.time=16;
  const h=s.hunters[0];
  assert.equal(N.sees(s,h),false);
  N.step(s,{},.05);
  assert.equal(h.memory,0);
  N.step(s,{forward:1,run:true},.05);
  assert.ok(h.memory>0);
  for(let i=0;i<50;i++){
    N.step(s,{},.05);
    assert.notEqual(N.tile(s,h.x,h.y),'#');
  }
});
test('quiet mode disables pursuit',()=>{
  const s=load(1);
  const start=at(s,s.hunters[0]);
  for(let i=0;i<500;i++) N.step(s,{forward:1,run:true},.05,0);
  assert.equal(at(s,s.hunters[0]),start);
  assert.equal(s.caught,0);
});

// Nightwalk Studio: keep the authoring tools and the playable build in sync.
const kit=require('./maze.js'),pack=require('./pack.js'),fs=require('node:fs'),vm=require('node:vm');

test('seeds reproduce maps, and all generated items are reachable',()=>{
  for(let i=0;i<80;i++){
    const opts={seed:'case-'+i,keys:i%10+1,guards:i%9,width:9+i%41,height:9+i%23,loops:i%2?100:0};
    const text=kit.generate(opts);
    assert.equal(kit.generate(opts),text);
    const a=kit.analyze(text),s=N.parse(text);
    assert.equal(a.isolated.length,0);
    assert.equal(a.keys.length,opts.keys);
    assert.equal(a.guards.length,opts.guards);
    assert.equal(a.pickupOrder.length,a.keys.length);
    for(const next of a.route.slice(1)){
      const start=at(s,s),dir=next-start;
      assert.ok([1,-1,s.w,-s.w].includes(dir));
      s.a=dir===1?0:dir===-1?Math.PI:dir>0?Math.PI/2:-Math.PI/2;
      for(let k=0;k<10;k++)N.move(s,1,0,0,.1/2.6);
      assert.equal(at(s,s),next);
    }
    assert.ok(s.won);
  }
});

test('optimal route agrees with exhaustive search in (position, keys) space',()=>{
  for(let i=0;i<20;i++){
    const a=kit.analyze(kit.generate({seed:i,width:11,height:9,keys:4,loops:i*5}));
    const queue=[[a.start,0,0]],seen=new Set();
    for(const [p,mask,steps] of queue){
      if(mask===15 && p===a.exit){assert.equal(steps,a.steps);break}
      for(const next of [p-1,p+1,p-a.width,p+a.width]){
        if(a.rows[Math.floor(next/a.width)][next%a.width]==='#')continue;
        const index=a.keys.indexOf(next),set=index<0?mask:mask|(1<<index);
        const tag=next*16+set;
        if(!seen.has(tag)){seen.add(tag);queue.push([next,set,steps+1])}
      }
    }
  }
});
test('more than ten keys uses a bounded walk, with the exit last',()=>{
  const a=kit.analyze('#########\n#SKKKKKK#\n#KKKKKKX#\n#.......#\n#########');
  assert.equal(a.exact,false);
  assert.equal(a.pickupOrder.length,12);
  assert.equal(a.route.at(-1),a.exit);
});
test('isolated floor is identified without blocking a playable map',()=>{
  const a=kit.analyze('#####\n#SKX#\n#####\n#...#\n#####');
  assert.deepEqual(a.isolated,[16,17,18]);
  assert.equal(a.steps,2);
});
test('Tiled wall rectangles cover exactly the CSV collision grid',()=>{
  const source=kit.generate(),m=kit.tiled(source);
  const grid=Array.from({length:m.height},()=>Array(m.width).fill(0));
  for(const r of m.layers[0].objects)grid[r.y/32].fill(1,r.x/32,(r.x+r.width)/32);
  assert.equal(grid.map(r=>r.join(',')).join('\n'),kit.csv(source));
  assert.equal(m.layers[1].objects.length,6);
  assert.equal(kit.svg(source).includes('polyline'),false);
  assert.ok(kit.svg(source,true).includes('polyline'));
});
test('single HTML build escapes user metadata and inlines all runtime code',async()=>{
  const files=await pack.load(__dirname);
  const title='</script><b>user title</b>';
  const html=pack.build(files,{map:kit.generate(),title});
  assert.ok(!html.includes(title));
  assert.ok(!/<script[^>]+src=|<link rel="stylesheet"/.test(html));
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,6);
  for(const [,src] of scripts)new vm.Script(src);
  const scope={window:{}};
  vm.runInNewContext(scripts[0][1],scope);
  assert.equal(scope.window.NIGHTWALK_PACK.title,title);
  assert.ok(html.includes('Apache License'));
  const ids=new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
  for(const id of ['studioLink','prev','next','edit','wordmark','byline'])assert.ok(ids.has(id),id);
  assert.ok(!pack.build(files,{map:kit.generate(),music:false}).includes('window.NIGHTWALK_AUDIO = ['));
});
test('embedded track is complete and studio can build offline',async()=>{
  const html=await require('./offline.js')();
  const scope={window:{}};
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for(const [,src] of scripts)new vm.Script(src);
  vm.runInNewContext(scripts[0][1],scope);
  const files=scope.window.NIGHTWALK_SOURCES;
  vm.runInNewContext(files['music.js'],scope);
  assert.ok(Buffer.from(scope.window.NIGHTWALK_AUDIO,'base64').length>100000);
  assert.equal(files['index.html'],fs.readFileSync(__dirname+'/index.html','utf8'));
});
test('CLI writes the full bundle without overwriting existing output',async()=>{
  const cli=require('./cli.js');
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'nw-'));
  try{
    await cli(['--seed','one','--out',dir]);
    assert.equal(fs.readdirSync(dir).length,7);
    await assert.rejects(cli(['--out',dir]),/Already exists/);
    await assert.rejects(cli(['--width','14','--out',dir]),/odd/);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
