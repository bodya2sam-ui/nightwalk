'use strict';

/** A software raycaster. All surfaces are drawn once at startup, then sampled from memory. */
function createRenderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const size=512, tau=2*Math.PI, clamp=n=>Math.min(1,Math.max(0,n));
  let seed=53;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function surface(w,h,paint) {
    const el=document.createElement('canvas');
    el.width=w;
    el.height=h;
    const g=el.getContext('2d');
    paint(g,(color,x,y,width,height)=>{
      g.fillStyle=color;
      g.fillRect(x,y,width,height);
    },(value,x,y,px,color,align='center')=>{
      g.textAlign=align;
      g.fillStyle=color;
      g.font='bold '+px+'px Arial, sans-serif';
      g.fillText(value,x,y);
    });
    return el;
  }
  function texture(paint) {
    const t=surface(size,size,paint);
    return t.getContext('2d').getImageData(0,0,size,size).data;
  }

  function shop(name,color,index) {
    return texture((g,rect,text)=>{
      rect('#34464b',0,0,512,512);
      rect('#162023',0,8,512,95);
      rect('#050910',0,98,512,12);
      rect('#182327',0,110,512,380);
      for(let j=0;j<6;j++) {
        rect('#0b1014',j*88,12,2,84);
        rect('#455456',j*88,12,1,84);
      }
      g.shadowBlur=15;
      g.shadowColor=color;
      text(name,256,73,55,color);
      g.shadowBlur=0;
      rect(color,25,105,462,3);
      if(index%2) {
        for(let j=0;j<29;j++) {
          const y=116+12*j;
          rect(j%3?'#526166':'#48585b',23,y,466,9);
          rect('#7a8580',23,y,466,1);
          rect('#273638',23,y+7,466,3);
        }
        rect('#141b1e',212,410,88,17);
        rect('#697571',218,413,76,3);
        if(index===3) {
          g.save();g.translate(269,274);g.rotate(-.08);
          rect('#e7dcc1',-65,-69,130,128);rect('#942311',-65,-69,130,34);
          text('ВНИМАНИЕ',0,-44,18,'#fffce1');
          text('ЗАКРЫТО',0,6,22,'#151515');
          rect('#262a29',-50,22,100,3);rect('#262a29',-50,33,74,2);
          g.restore();
        }
      } else {
        const grad=g.createLinearGradient(0,110,0,470);
        grad.addColorStop(0,'#081217');grad.addColorStop(.75,'#37555a');grad.addColorStop(1,'#152025');
        rect(grad,24,114,464,356);
        for(let i=0;i<3;i++){
          const x=48+i*148;
          rect('#14272c',x,200,118,224);
          for(let j=0;j<5;j++){
            for(let k=0;k<8;k++)rect(random()<.5?'#526264':'#304448',x+4+14*k,206+j*43,11,32);
            rect('#11181c',x,240+j*43,118,6);
          }
          rect('#86aaad',x,178,118,4);
        }
        for(let i=0;i<6;i++)rect('#aadbea0d',32+i*80,110,45,350);
        rect('#061012',237,111,37,360);
        rect('#607472',241,111,3,360);
        rect('#abb5a4',252,279,8,63);
        rect('#e38355',85,221,100,134);
        text('−50%',135,291,36,'#22140e');
        text('SALE',135,316,15,'#281309');
      }
      for(const x of [0,488]) {
        rect('#233034',x,94,24,390);rect('#849594',x+3,99,3,378);
      }
      rect('#0b1115',0,472,512,36);
      rect('#718181',0,475,512,3);
      rect('#10171a',0,508,512,4);
      for(let i=0;i<420;i++)rect('#080c101c',random()*512,random()*512,1,random()*41);
    });
  }
  function concrete(label,accent) {
    return texture((g,r,txt)=>{
      r('#758484',0,0,512,512);
      for(let i=0;i<10000;i++)r(random()>.5?'#1215121f':'#efe6c418',random()*512,random()*512,random()*6,random()*4);
      for(let i=0;i<500;i++)r('#1815160d',random()*512,0,random()*8,random()*410);
      r('#253537',0,315,512,197);
      r(accent,0,310,512,19);
      for(let i=0;i<4;i++) {
        r('#273539',i*128,0,2,512);
        r('#83908c',i*128+2,0,1,512);
        for(const y of [24,289,453])r('#344344',i*128+10,y,5,5);
      }
      r('#10191d',0,470,512,42);r('#899a97',0,473,512,4);
      r('#142123',152,92,208,185);
      txt(label,256,232,133,accent);
      txt('SECTOR',256,126,20,'#eae4d1');
      r('#233137',64,0,12,450);r('#52666d',65,0,3,454);
      for(const y of [16,231,389])r('#1f2323',59,y,22,13);
      r('#1e2221',0,0,512,29);
      r('#eefdfa',185,27,142,7);
    });
  }
  const walls=[
    shop('L U M E N','#b1faf4',0),shop('К И Н О','#ff6937',1),
    shop('A T R I U M','#c7eeed',2),shop('Nº 08','#ffdabe',3),
    concrete('01','#fb743e'),concrete('02','#ffb456'),concrete('P3','#8de0c5')
  ];
  const grain=new Float32Array(65536).map(()=>random()-.5);
  const stripe=new Float32Array(512).map((_,i)=>Math.exp(-Math.abs(i-256)/69));
  const floor=texture((g,r)=>{
    r('#405155',0,0,512,512);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      r('#1b262b',i*128,j*128,128,128);
      r((i+j)%2?'#526164':'#51676d',i*128+2,j*128+2,125,125);
      r('#889293',i*128+2,j*128+2,125,1);
    }
    for(let i=0;i<27000;i++)r(random()<.5?'#050e141d':'#d1f3ff1b',random()*512,random()*512,4,1);
    for(let i=0;i<55;i++)r('#99babb19',random()*512,random()*512,random()*90,1);
  });
  const ceiling=texture((g,r)=>{
    r('#151f24',0,0,512,512);
    for(let i=0;i<8;i++){
      r('#36464b',0,i*64,512,60);
      for(let j=0;j<8;j++)r('#131d20',j*64,i*64,2,60);
    }
    r('#0c1419',89,198,334,116);r('#57777d',98,204,316,104);
    for(let i=0;i<3;i++)r('#e2ffff',108,212+i*32,296,24);
    for(let i=0;i<9;i++)r('#101619',120,80+i*5,144,3);
    r('#141d20',0,420,512,16);r('#789092',0,421,512,3);
    r('#382521',0,442,512,13);r('#a15338',0,443,512,2);
  });

  // Billboards are clipped by the wall depth buffer, including the shadow's limbs.
  const guard=surface(300,640,(g,r)=>{
    const shape=(c,points)=>{
      g.fillStyle=c;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill();
    };
    g.fillStyle='#030709';g.beginPath();g.ellipse(151,70,36,52,-.08,0,tau);g.fill();
    shape('#030709',[[129,80],[174,85],[182,116],[228,141],[244,206],[248,308],[269,401],[253,418],[220,327],[202,247],[209,410],[195,411],[189,544],[202,618],[220,633],[178,635],[149,409],[107,610],[100,631],[60,633],[82,606],[99,400],[84,392],[97,238],[66,310],[46,421],[33,400],[42,295],[66,143],[127,113]]);
    shape('#122127',[[62,174],[66,143],[127,113],[81,152],[50,278]]);
    shape('#1f2827',[[183,119],[228,141],[240,194],[219,149]]);
    g.shadowBlur=18;g.shadowColor='#ff571c';
    r('#ff9a61',129,69,11,4);r('#ff9a61',159,68,11,4);
    for(let i=0;i<5;i++)r('#05090c',39+i*3,400,2,18+random()*16);
  });
  const key=surface(200,260,(g,r)=>{
    g.strokeStyle='#ffdf83';g.lineWidth=14;g.beginPath();g.arc(100,75,40,0,tau);g.stroke();
    r('#ffcf4b',92,109,16,113);r('#ffdf83',99,200,43,20);r('#ffdf83',100,170,28,15);
    r('#fffbe9',95,116,4,96);
  });
  const exit=surface(370,512,(g,r,txt)=>{
    r('#1f3934',10,0,350,512);r('#60ffbb',12,5,346,505);r('#0b2620',20,13,330,499);
    r('#65ffbf',32,28,306,82);txt('ВЫХОД',185,89,58,'#061813');
    r('#153b31',38,134,294,378);r('#132420',42,138,286,374);
    r('#71ebba',84,295,200,18);r('#72e0b7',182,140,4,372);
  });
  const sign=surface(650,230,(g,r,txt)=>{
    r('#03080a',44,0,6,108);r('#03080a',602,0,6,108);
    r('#050909',0,94,650,132);r('#253438',3,98,644,114);
    r('#0a1216',8,102,634,106);r('#ff6a2d',13,107,112,96);
    txt('01',69,182,72,'#15191b');txt('ГАЛЕРЕЯ',324,177,58,'#ddf5ec');
    txt('↑',569,181,82,'#ff813f');
  });
  const halo=surface(256,256,(g,r)=>{
    const grad=g.createRadialGradient(128,128,0,128,128,128);
    grad.addColorStop(0,'#ffffffc0');grad.addColorStop(.21,'#ffffff60');grad.addColorStop(1,'#ffffff00');
    r(grad,0,0,256,256);
  });
  const tints={};
  function glow(x,y,w,h,color,power) {
    if (!tints[color]) tints[color]=surface(256,256,(g,r)=>{
      g.drawImage(halo,0,0);g.globalCompositeOperation='source-in';r(color,0,0,256,256);
    });
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(power);
    ctx.drawImage(tints[color],x-w/2,y-h/2,w,h);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }

  let image,zBuffer,vignette;
  const hits=[];
  function resize(w,h) {
    if (image && canvas.width===w && canvas.height===h) return;
    canvas.width=w;canvas.height=h;
    zBuffer=new Float32Array(w);image=ctx.createImageData(w,h);
    vignette=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)*.51);
    vignette.addColorStop(.25,'#01050a00');vignette.addColorStop(1,'#000408c7');
  }
  function draw(s,now,options={}) {
    const {cover=false,sector=0,offset=0,bob=0,danger=0,calm=false}=options;
    const W=canvas.width,H=canvas.height, data=image.data;
    const c=Math.cos(s.a),b=Math.sin(s.a),f=Math.max(W*.68,H*.77);
    const cx=W*(.5+offset),cy=Math.round(H*((cover && H>W)?.31:.5)+bob*H);
    const haze=cover?.25:.12;
    const light=.98+.02*Math.sin(now*7);
    // Compute each column once. Pixels covered by walls skip expensive floor sampling.
    for (let x=0; x<W; x++) {
      const plane=(x-cx)/f;
      hits[x]=Nightwalk.ray(s,c-b*plane,b+c*plane);
      zBuffer[x]=hits[x].t;
    }
    // Horizontal scanlines give perspective-correct world coordinates on both planes.
    for(let y=0;y<H;y++){
      const down=y>=cy, d=Math.abs(y-cy+.5), t=f*.5/d;
      const dx=-b*t/f,dy=c*t/f;
      let u=s.x+c*t-cx*dx,v=s.y+b*t-cx*dy;
      const tex=down?floor:ceiling,shade=light/(1+t*.35);
      for(let x=0,p=y*W*4;x<W;x++,u+=dx,v+=dy,p+=4) {
        if(t>zBuffer[x]+.005) continue;
        const i=(u*512)&511,j=(v*512)&511,l=(i+j*512)*4;
        const lit=((Math.floor(u)+Math.floor(v)*3+sector)%3!==0);
        const panel=!down && tex[l]>190;
        const shine=lit?stripe[i]*stripe[j]:0;
        const m=panel?(lit?1.07:.21):shade*(down?.46+shine:.56+shine*1.7);
        data[p]=4+tex[l]*m;data[p+1]=10+tex[l+1]*m;data[p+2]=15+tex[l+2]*m;
        data[p+3]=255;
      }
    }
    for(let x=0;x<W;x++){
      const plane=(x-cx)/f,dx=c-b*plane,dy=b+c*plane;
      const {t,u,vertical,x:i,y:j}=hits[x];
      const h=f/t,top=cy-h*.5,end=cy+h*.5;
      const hash=(i*17+j*31+sector*11+(vertical?5:0))%9;
      let mat=hash<6?hash%4:4+sector;
      if (sector===2 && hash%3) mat=6;
      if (cover && j===0) mat=([1,0,1,4,2,1,4,0,3])[i%9];
      if (cover && j===4) mat=([1,4,1,0,4,1,3,0,4])[i%9];
      const surface=walls[mat], col=Math.min(511,Math.floor(512*((vertical?dx<0:dy>0)?1-u:u)));
      const fog=1/(1+haze*t*t*.36), torch=1/(1+plane*plane*6);
      const m=(.48+.48*torch)*(vertical?.92:1)*light*fog;
      const near=Math.max(0,Math.floor(top)),far=Math.min(H,Math.ceil(end));
      const murk=1-fog;
      for(let y=near;y<far;y++) {
        const row=Math.min(511,Math.max(0,Math.floor((y+.5-top)*512/h)));
        const l=(row*512+col)*4,p=(y*W+x)*4;
        const emit=row<110 && (surface[l]>174 || surface[l+1]>185);
        data[p+3]=255;
        const k=emit?1.12*fog+.33:m*(1-.54*Math.abs(row-239)/272);
        data[p]=2+murk*9+surface[l]*k;
        data[p+1]=6+murk*31+surface[l+1]*k;
        data[p+2]=9+murk*35+surface[l+2]*k;
      }
      // Broken reflections on the tile floor.
      for(let y=far;y<H;y++) {
        const p=(y*W+x)*4;
        const ripple=grain[(y*W+x)&65535]*8+grain[y&65535]*6;
        const sy=Math.max(0,Math.min(far-1,Math.floor(2*end-y+ripple)));
        const q=(sy*W+x)*4,amount=.46/(1+(y-end)/h);
        data[p]+=data[q]*amount;data[p+1]+=data[q+1]*amount;data[p+2]+=data[q+2]*amount;
      }
    }
    ctx.putImageData(image,0,0);
    const things=cover?s.items:s.items.concat(calm?[]:s.hunters);
    const queue=[];
    for(const obj of things){
      const x=obj.x-s.x,y=obj.y-s.y,t=x*c+y*b;
      if (t>.1) queue.push({t,x:cx+f*(y*c-x*b)/t,type:obj.type||'H'});
    }
    for(const obj of queue.sort((a,b)=>b.t-a.t)){
      const {x,t,type}=obj,scale=f/t;
      const hunter=type==='H', banner=type==='B', pickup=type==='K';
      const sprite=hunter?guard:banner?sign:pickup?key:exit;
      const height=scale*(hunter?.94:banner?.235:pickup?.28:.91);
      const width=height*sprite.width/sprite.height;
      let y=cy+scale*.5-height;
      if (pickup) y=cy-height*.42+Math.sin(now*2.1)*.025*scale;
      if (banner) y=cy-scale*.5;
      if ((banner && W<H) || x+width<0 || x-width>W) continue;
      ctx.save();
      ctx.beginPath();
      let start=-1;
      const left=Math.max(0,Math.floor(x-width)),right=Math.min(W,Math.ceil(x+width));
      for(let i=left;i<=right;i++){
        if(i<right && zBuffer[i]>t) {
          if(start===-1) start=i;
        }else if(start!==-1){
          ctx.rect(start,0,i-start,H);start=-1;
        }
      }
      ctx.clip();
      const ground=cy+scale*.5;
      if (pickup || type==='X'){
        const color=pickup?'#ff9830':'#18ffa3';
        glow(x,y+height*.5,width*1.9,height*1.8,color,.74);
        glow(x,ground,width*1.9,height*.23,color,.46);
      }
      if (hunter) {
        glow(x,cy,width*1.95,height*1.65,'#92e4e9',cover?.65:.24);
        ctx.fillStyle='#000a';ctx.beginPath();ctx.ellipse(x,ground,width*.66,height*.04,0,0,tau);ctx.fill();
      }
      ctx.save();
      ctx.translate(x,2*ground-y);
      ctx.scale(1,-1);
      ctx.globalAlpha=hunter?.45:.15;
      ctx.drawImage(sprite,-width/2,0,width,height);
      ctx.restore();
      ctx.drawImage(sprite,x-width/2,y,width,height);
      ctx.restore();
    }
    // Diffuse bloom on visible ceiling tubes and orange storefronts.
    for(let x=24;x<W;x+=52){
      for(let y=10;y<cy-10;y+=5) {
        const p=(y*W+x)*4;
        if (data[p+1]>212 && data[p+2]>210){
          glow(x,y,152,81,'#94dfed',.22);
          break;
        }
        if (data[p]>222 && data[p+1]<160) {
          glow(x,y,175,123,'#ff4d0b',.42);
          break;
        }
      }
    }
    if (cover) {
      glow(cx,cy-H*.08,W*.49,H*1.32,'#408896',.37);
      glow(cx+H*.53,H*.27,H*.72,H*.43,'#ff5020',.65);
      glow(cx-H*.36,H*.29,H*.44,H*.33,'#ff7637',.21);
    }
    ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
    if(danger>0) {
      ctx.globalAlpha=danger*(.22+.08*Math.sin(now*8));
      ctx.fillStyle='#c21c08';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    }
    for(let i=0;i<(cover?160:38);i++){
      const x=(grain[i]+.5)*W+Math.sin(now*.3+i)*8,y=((grain[i+300]+.5)*H+now*(2+i%5))%H;
      ctx.fillStyle=i%4?'#dbfaff40':'#ffb27955';
      ctx.fillRect(x,y,i%2+1,1);
    }
  }
  return {draw,resize};
}
