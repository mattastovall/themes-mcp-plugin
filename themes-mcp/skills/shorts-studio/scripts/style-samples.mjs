// Rebuild bundled, silent style references from the original scene studies.
import { createCanvas } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { draw, renderers } from './scenes.mjs';

const dir = fileURLToPath(new URL('../examples/', import.meta.url));
mkdirSync(dir, {recursive:true});
const canvas = createCanvas(360,640);
const ctx = canvas.getContext('2d');
function printPass() {
  const pixels = ctx.getImageData(0,0,360,640);
  const palette = [[16,34,58],[22,84,100],[39,151,150],[226,88,46],[252,183,73],[255,241,191]];
  for(let i=0; i<pixels.data.length; i+=4){
    const x=i/4%360, y=Math.floor(i/1440);
    const luma=.3*pixels.data[i]+.6*pixels.data[i+1]+.1*pixels.data[i+2];
    const dot=10*Math.sin((x+y)*.94)*Math.sin((x-y)*.94);
    pixels.data.set(palette[Math.min(5, Math.max(0,Math.floor((luma+dot-14)/36)))],i);
  }
  ctx.putImageData(pixels,0,0);
}
// Match the horizon, sun and moving foreground across six motion treatments.
const horizons=['paper','wire','noir','pixel','ink','deco'];
function horizon(style,t){
  const c=ctx;
  const [sky,sun,far,near,light]={
    paper:['#fce6bb','#e75035','#c9784b','#114945','#fde1a6'],
    wire:['#12092e','#fe4f80','#3d2261','#170e39','#62f4ff'],
    noir:['#b2b4b1','#fffbdd','#65696b','#101119','#f3efe0'],
    pixel:['#5153ad','#fff390','#ae539d','#312451','#ff947c'],
    ink:['#e6e1d1','#bd4030','#91938b','#182626','#d8d1bd'],
    deco:['#183442','#f7ca74','#395660','#101b27','#d49948'],
  }[style];
  const pixel=style==='pixel', wire=style==='wire',deco=style==='deco',ink=style==='ink';
  if(pixel||ink||style==='paper')t=Math.floor(t*(pixel?24:48))/(pixel?24:48);
  const a=t*Math.PI*2, y=320+75*Math.cos(a);
  c.save();c.fillStyle=sky;c.fillRect(0,0,360,640);
  function path(points,color,width=1,fill=false){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  }
  if(style==='paper'){c.shadowBlur=14;c.shadowColor='#50201085';c.shadowOffsetY=9}
  if(deco)for(let i=0;i<60;i++){
    const theta=i*Math.PI/30+.1*Math.sin(a);
    path([[180,y],[180+500*Math.cos(theta),y+500*Math.sin(theta)]],light,1);
  }
  c.fillStyle=sun;c.beginPath();c.arc(180,y,92,0,7);c.fill();
  if(wire)for(let i=0;i<10;i++)c.fillStyle=sky,c.fillRect(80,y+i*10,200,1+i*.6);
  for(let j=0;j<3;j++){
    const ridge=[];
    for(let x=-4;x<=366;x+=deco?45:2){
      const k=x+(j+1)*14*Math.sin(a);
      ridge.push([x,310+j*47+Math.sin(k/57+j)*51+Math.cos(k/24)*13+(ink?Math.sin(x*44)*4:0)]);
    }
    path([...ridge,[366,650],[-4,650]],j===0?far:near,1,true);
    if(wire||deco)path(ridge,light,2);
    if(wire)for(const [x,h] of ridge.filter((_,i)=>i%9===0))path([[x,h],[x*1.5-90,510]],light);
  }
  c.fillStyle=near;c.fillRect(0,430,360,210);c.shadowBlur=c.shadowOffsetY=0;
  for(let i=0;i<32;i++){
    const v=(i+t)%32/32,h=430+v*v*210;
    const x=180+Math.sin(i*13+a)*v*46,w=10+Math.cos(i*7+a)*9+v*35;
    if(wire||deco)path([[0,h],[360,h]],far);
    path([[x-w,h],[x+w,h]],light,1+v*3);
  }
  if(wire)for(let i=-10;i<=10;i++)path([[180+i*12,430],[180+i*80,640]],light);
  if(style==='noir')for(let i=-5;i<16;i++){
    const h=i*55+20*Math.sin(a);path([[0,h],[360,h-135]],near,14);
  }
  c.restore();
  if(pixel){
    const small=createCanvas(72,128);
    small.getContext('2d').drawImage(canvas,0,0,72,128);
    c.save();c.imageSmoothingEnabled=false;c.drawImage(small,0,0,360,640);c.restore();
  }
}
for(const look of [...Object.keys(renderers),'print',...horizons]){
  if(process.argv.length>2&&!process.argv.slice(2).includes(look))continue;
  const enc=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size','360x640','-framerate','24','-i','-','-an','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',dir+look+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=once(enc,'close');
  for(let f=0; f<96; f++){
    const t=f/96;
    if(horizons.includes(look))horizon(look,t);
    else draw(canvas,look==='print'?'miniature':look,30+120*t,180,.5+t*2);
    if(look==='print') printPass();
    if(f===48)writeFileSync(dir+look+'.jpg',canvas.toBuffer('image/jpeg',91));
    if(!enc.stdin.write(canvas.data()))await once(enc.stdin,'drain');
  }
  enc.stdin.end();
  if((await done)[0]!==0)throw Error('Failed to encode '+look);
}
