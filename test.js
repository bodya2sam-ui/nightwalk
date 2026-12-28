const assert=require('node:assert/strict'),N=require('./engine.js');
const level=require('node:fs').readFileSync('index.html','utf8').match(/<textarea[^>]*>([^<]+)/)[1];
const s=N.parse(level);
assert.equal(s.total,3);
assert.equal(N.ray(s,1,0).t,8.5);
assert.throws(()=>N.parse(level.replace('S','.')));
assert.throws(()=>N.parse('#######\n#S.#KX#\n#######\n#.....#\n#######'));
for(let i=0;i<100;i++)N.move(s,-1,0,0,.05);
assert(s.x>1.18&&s.x<1.32);
const p=N.parse(level);
function walk(path){
  for(const d of path){
    p.a='RDLU'.indexOf(d)*Math.PI/2;
    for(let i=0;i<10;i++)N.move(p,1,0,0,.1/2.6);
  }
}
walk('RRRRR');assert.equal(p.keys,1);
walk('LLLLLDDRRDDLLDD');assert.equal(p.keys,2);
walk('RRRRUURRDDRRUURRRRDDLL');
assert.equal(p.keys,3);
walk('RRUUUUU');assert(p.won);
const q=N.parse('#####\n#SXK#\n#...#\n#...#\n#####');
for(let i=0;i<10;i++)N.move(q,1,0,0,.1/2.6);
assert.equal(N.move(q,0,0,0,0),'locked');
console.log('All checks passed');
