'use strict';
/** Build one self-contained HTML file from the same sources used by GitHub Pages. */
const NightwalkPack = (() => {
  const node=typeof module==='object' && module.exports;
  const N=node?require('./engine.js'):Nightwalk;
  const assets=['index.html','style.css','engine.js','renderer.js','editor.js','music.js','game.js','LICENSE'];
  function build(files,opts={}) {
    const map=N.parse(opts.map).rows.join('\n');
    const clean=(value,length)=>String(value||'').trim().replace(/[\u0000-\u001f]/g,' ').slice(0,length);
    const config={map,title:clean(opts.title,42)||'Nightwalk',author:clean(opts.author,40)};
    for(const name of assets){
      if(name==='music.js' && opts.music===false)continue;
      if(!files[name]?.length)throw Error('Missing '+name);
    }
    const metadata=JSON.stringify(config).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
    const script=(s)=>'<script>\n'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>';
    let html=files['index.html'].replace(/\s*<script defer src="[^"]+"><\/script>/g,'')
      .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+files['style.css']+'\n</style>')
      .replace(/<a id="studioLink".*?<\/a>/,'<span id="studioLink" hidden></span>');
    const js=assets.filter(n=>n.endsWith('.js') && (n!=='music.js'||opts.music!==false)).map(n=>script(files[n])).join('\n');
    const license='<!-- Generated with Nightwalk Studio. Runtime: Apache-2.0.\n'+files.LICENSE.replace(/--/g,'- -')+'\n-->';
    html=html.replace('</body>',()=>license+'\n'+script('window.NIGHTWALK_PACK='+metadata+';')+'\n'+js+'\n</body>');
    return html;
  }
  async function load(root='./') {
    if(node) {
      const fs=require('node:fs'),path=require('node:path');
      return Object.fromEntries(assets.map(name=>[name,fs.readFileSync(path.join(root,name),'utf8')]));
    }
    if(window.NIGHTWALK_SOURCES)return window.NIGHTWALK_SOURCES;
    const pairs=await Promise.all(assets.map(async name=>{
      const res=await fetch(new URL(name,new URL(root,location.href)),{cache:'no-cache'});
      if(!res.ok)throw Error(name+' · '+res.status);
      const text=await res.text();
      if(name!=='index.html' && /^\s*<!doctype/i.test(text))throw Error(name);
      return [name,text];
    }));
    return Object.fromEntries(pairs);
  }
  return {assets,build,load};
})();
if(typeof module!=='undefined')module.exports=NightwalkPack;
