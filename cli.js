#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const maze=require('./maze.js'),pack=require('./pack.js');
const usage='node cli.js [--seed code | --input map.txt] [--width 21 --height 15 --keys 3 --guards 1 --loops 18] [--title Name --author Name --silent] [--out build] [--force]';

async function run(args) {
  const {values}=require('node:util').parseArgs({args,options:{
    ...Object.fromEntries('input out seed width height keys guards loops title author'.split(' ').map(k=>[k,{type:'string'}])),
    silent:{type:'boolean'},force:{type:'boolean'},help:{type:'boolean'}
  }});
  if(values.help){console.log(usage);return}
  for(const [name,low,high,odd] of [['width',9,49,true],['height',9,49,true],['keys',1,10],['guards',0,8],['loops',0,100]]){
    if(values[name]===undefined)continue;
    const v=Number(values[name]);
    if(!Number.isInteger(v)||v<low||v>high||(odd && !(v%2)))throw Error('Expected '+(odd?'odd ':'')+name+' '+low+'..'+high);
  }
  const text=values.input?fs.readFileSync(values.input,'utf8'):maze.generate(values);
  const info=maze.analyze(text),dir=path.resolve(values.out||'build');
  const files=await pack.load(__dirname);
  const result={
    'index.html':pack.build(files,{...values,map:text,music:!values.silent}),
    'level.txt':info.rows.join('\n')+'\n',
    'map.svg':maze.svg(text),'solution.svg':maze.svg(text,true),
    'walls.csv':maze.csv(text),'level.tmj':JSON.stringify(maze.tiled(text),null,2),
    'analysis.json':JSON.stringify(info,null,2)
  };
  fs.mkdirSync(dir,{recursive:true});
  const file=name=>path.join(dir,name);
  const conflict=Object.keys(result).find(name=>fs.existsSync(file(name)));
  if(conflict && !values.force)throw Error('Already exists: '+file(conflict)+' (use --force to overwrite)');
  for(const [name,data] of Object.entries(result))fs.writeFileSync(file(name),data,{flag:values.force?'w':'wx'});
  console.log(info.width+'×'+info.height+' | '+info.keys.length+' keys | '+info.steps+(info.exact?' optimal':' walkable')+' steps | '+dir);
}
if(require.main===module)run(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1});
module.exports=run;
