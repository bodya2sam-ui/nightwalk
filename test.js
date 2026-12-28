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
