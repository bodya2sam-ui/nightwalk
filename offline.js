#!/usr/bin/env node
'use strict';
/** Copy the studio and its trusted game template into one offline HTML document. */
const fs=require('node:fs'),path=require('node:path');
const pack=require('./pack.js');
async function offline(){
  const files=await pack.load(__dirname);
  const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
  const scripts=read('studio.html').matchAll(/<script defer src="([^"]+)"><\/script>/g);
  const content=[...scripts].map(m=>read(m[1]).replace(/<\/script/gi,'<\\/script'));
  const template='window.NIGHTWALK_SOURCES='+JSON.stringify(files).replace(/</g,'\\u003c')+';';
  const html=read('studio.html').replace(/\s*<script defer src="[^"]+"><\/script>/g,'');
  return html.replace('</body>',()=>[template,...content].map(s=>'<script>\n'+s+'\n</script>').join('\n')+'\n</body>');
}
if(require.main===module)offline().then(html=>{
  const output=process.argv[2]||'Nightwalk-Studio.html';
  fs.writeFileSync(output,html,{flag:'wx'});console.log(output);
}).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports=offline;
