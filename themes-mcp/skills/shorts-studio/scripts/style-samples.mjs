// Rebuild bundled, silent style references from the original scene studies.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { draw, renderers } from './scenes.mjs';

const dir = fileURLToPath(new URL('../silent-studies/', import.meta.url));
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
const studies=['paper','wire','noir','pixel','ink','deco'];
function study(style,t){
  const c=ctx, tau=2*Math.PI,a=t*tau,s=Math.sin(a);
  let seed=717;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h,r=0){c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fillStyle=color;c.fill()}
  function path(color,d,w=0){const p=new Path2D(d);if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke(p)}else{c.fillStyle=color;c.fill(p)}}
  function line(color,x,y,u,v,w=1){path(color,'M'+x+' '+y+'L'+u+' '+v,w)}
  function bg(x,y){const g=c.createLinearGradient(0,0,0,640);g.addColorStop(0,x);g.addColorStop(1,y);rect(g,0,0,360,640)}
  c.save();
  if(style==='ink'){
    bg('#f5eddb','#dfd7bf');
    for(let i=0;i<3500;i++)rect('#42322217',random()*360,random()*640,random()*3,.55);
    for(let j=0;j<5;j++){
      c.save();c.translate(-32+j*96,680);c.rotate((j-2)*.124+.02*s);
      for(let k=0;k<7;k++){
        const y=-110*k;
        for(let m=0;m<40;m++)rect('#1b32230b',random()*18,y-107,2+random()*6,105);
        oval('#3446328c',12,y,13,3);
        for(let n=-2;n<=2;n++)oval('#47564352',12+23*n,y-17,6,38,n*.68+.11*s);
      }c.restore()
    }
    path('#212723','M-5 503 Q72 423 188 386 L351 307 L191 395 Q80 442 -5 539');
    for(let i=0;i<160;i++){let x=random()*320;oval('#25272924',x,507-.61*x+random()*11,random()*21,random()*3,-.55)}
    c.save();c.translate(184,357);c.rotate(.08*s);
    path('#191f21','M-18 0L-111 102L-60 16L-132 73L-52 -21Z');
    for(let x of [0,21])line('#34291d',x,4,x+8,31,3);
    oval('#a52f20',0,-24,67,42,-.49);oval('#292623',-23,-23,54,24,-.58);
    for(let i=0;i<6;i++)oval('#f1e2c1ac',-37,-15+i*2,32,1,-.59);
    c.translate(40,-65);c.rotate(.3*Math.sin(a*2));oval('#a82c1a',0,0,32,30);
    path('#282623','M15 -4L56 3L17 10');oval('#fff3da',9,-7,5,5);oval('#161918',10,-7,3,3);
    c.restore();
    for(let i=0;i<220;i++)oval('#3633264c',random()*350,605-random()*160,random()*1.8,random()*1.8);
    rect('#a7311f',288,79,29,42);path('#f4ead7','M294 86V114H311V86ZM302 86V114M294 99H310',2)
  }else if(style==='noir'){
    bg('#081424','#96c4cb');
    const lit=t>.32&&t<.39?'#eefcff':'#df9e59';
    path('#090d15','M0 0H133V412L0 559ZM360 0H223V412L360 582');
    path('#142333','M0 640V534L156 386H201L360 539V640');
    for(let i=0;i<80;i++)rect('#afd7da61',random()*360,425+random()*215,random()*52,random()*2);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)rect(j===1?lit:'#234052',6+i*24,85+j*71+i*5,17,34);
    c.save();c.translate(0,6*s);rect('#080b0e',252,86,72,168);rect('#e73825',256,90,64,160);
    c.font='bold 37px sans-serif';c.fillStyle='#ffecc5';[...'JAZZ'].forEach((v,i)=>c.fillText(v,275,126+38*i));c.restore();
    c.save();c.translate(172+14*s,455);c.scale(1+.15*s,1+.15*s);
    path('#060914','M-40 115L-12 -50H15L44 119L21 121L1 10L-18 120ZM-56 21L-32 -138L-49 -169L-9 -156L27 -164L54 20Z');
    oval('#050914',0,-174,27,36);oval('#030614',0,-199,62,10,-.09);rect('#030614',-34,-229,69,36);
    path(lit,'M-32 -141L-17 -106L-19 -142L-6 -115L-28 -151M-59 -199L-32 -204L-28 -229L-36 -233L-37 -207');
    c.restore();
    for(let i=0;i<435;i++){const x=random()*440-40,y=(random()*688+1380*t)%688;line('#cbebff60',x,y,x-6,y+21)}
  }else if(style==='wire'){
    bg('#060916','#160b32');c.globalCompositeOperation='lighter';
    c.shadowBlur=5;c.shadowColor='#1246bb';
    const point=(u,v)=>{
      const r=85+34*Math.cos(v+3*u+a),x=r*Math.cos(u),y=r*Math.sin(u),z=34*Math.sin(v+3*u+a);
      const p=y*Math.cos(a)+z*Math.sin(a),d=390+y*Math.sin(a)-z*Math.cos(a);
      return [180+(x*.81+p*.58)*410/d,320+(p*.81-x*.58)*410/d];
    };
    for(let j=0;j<22;j++){
      c.beginPath();for(let i=0;i<=140;i++)c.lineTo(...point(tau*i/140,tau*j/22));
      c.strokeStyle=j<8?'#ff357f98':'#17c4edac';c.stroke();
    }
    for(let j=0;j<68;j++){
      c.beginPath();for(let i=0;i<=28;i++)c.lineTo(...point(j*tau/68,i*tau/28));
      c.strokeStyle='#428faf94';c.stroke()
    }
    for(let i=0;i<5;i++)oval('#b5f9ff',...point(a+i*.05,0),5-i,5-i);
    c.globalCompositeOperation='source-over'
  }else if(style==='paper'){
    bg('#ffce8f','#de5b31');c.shadowColor='#210f116e';c.shadowBlur=12;c.shadowOffsetY=12;
    for(let i=0;i<4;i++){
      const r=206-i*26;
      const p=new Path2D();p.rect(-10,-10,390,670);p.ellipse(180+(i+1)*5*s,292,r,r*1.38,.2,0,tau);
      c.fillStyle=['#f69042','#b63745','#63416f','#163d53'][i];c.fill(p,'evenodd')
    }
    for(let j=-1;j<=1;j+=2){
      c.save();c.translate(180+27*s,300+28*Math.cos(a));c.scale(j*(.64+.32*Math.sin(a*4)),1);c.rotate(.12*s);
      path('#162c3c','M0 5Q58 -124 145 -100Q147 -26 82 10Q144 92 55 101Q6 97 0 5');
      oval('#ffcf57',78,-41,72,29,-.67);oval('#f87642',60,48,41,32,.95);
      oval('#193950',91,-47,20,20);oval('#faf3cc',91,-47,12,12);
      for(let i=0;i<5;i++)oval('#fff4c8',38+i*13,-35-i*11,4,4);
      line('#0d3441',0,0,29,-74,3);oval('#0e2231',0,2,9,48);
      c.restore()
    }
    for(let i=0;i<18;i++)oval('#116762',i*24,610+68*Math.sin(i),27,133,Math.cos(i)+s*.15)
  }else if(style==='pixel'){
    bg('#1d1346','#6934a2');
    for(let i=0;i<135;i++)rect('#f1d8e9',random()*360,(random()*640+t*640)%640,4,5);
    for(let i=0;i<6;i++){const x=i%2?314:0,y=(i*119+t*1280)%680-30;rect('#a1616e',x,y,49,37);rect('#faac73',x+8,y,27,10);rect('#5b2857',x+14,y+20,16,12)}
    for(let j=0;j<3;j++){const x=180+93*s,y=415+22*Math.cos(a*2);rect('#fff589',x-4,y-48-(t*1200+140*j)%400,9,28)}
    const ship=['   1   ','  121  ','  131  ','1 131 1','1122211','1242421',' 4   4 '];
    const alien=[' 1   1 ','  111  ',' 11111 ','1121211','1111111','1 111 1',' 1   1 '];
    for(let i=0;i<2;i++){
      const x=180+(i?80:95)*s,y=i?122+25*s:420+22*Math.cos(a*2);
      (i?alien:ship).forEach((row,j)=>[...row].forEach((v,k)=>{if(+v)rect([null,i?'#96f975':'#fcf1da','#271645','#52edff','#f33650'][v],x+(k-3.5)*15,y+j*15,15,15)}));
      if(!i)rect('#ffa531',x-7,y+94,15,24+11*Math.sin(a*15))
    }
    const small=createCanvas(72,128);small.getContext('2d').drawImage(canvas,0,0,72,128);c.imageSmoothingEnabled=false;c.drawImage(small,0,0,360,640)
  }else if(style==='deco'){
    bg('#081c32','#287478');
    for(let j of [-1,1]){
      c.save();c.translate(180,482);c.rotate(j*(.45+s*.34));path('#fce9b425','M0 0L-120 -670H120Z');c.restore()
    }
    for(let i=-3;i<4;i++){
      const x=180+i*68,y=119+Math.abs(i)*117+Math.cos(a)*22;
      rect('#edb75f',x-1,y-78,3,80);
      for(let j=0;j<5;j++){
        const w=11+j*7,h=y+j*29;
        rect('#edb75f',x-w,h,w*2,640-h);rect('#102835',x-w+2,h+4,w*2-4,640-h);
        for(let k=-1;k<=1;k++)rect('#fdd486',x+k*6,h+9,3,13);
      }
      for(let j=-3;j<=3;j++)line('#d89b4e',x+j*10,y+140,x+j*10,640,2)
    }
    for(let i=0;i<5;i++)c.strokeStyle='#edbb72',c.strokeRect(9+i*3,12+i*3,342-i*6,616-i*6)
  }
  c.restore()
}
for(const look of [...Object.keys(renderers).filter(id=>id!=='diorama'),'print',...studies]){
  if(process.argv.length>2&&!process.argv.slice(2).includes(look))continue;
  const enc=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size','360x640','-framerate','24','-i','-','-an','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',dir+look+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const done=once(enc,'close');
  for(let f=0; f<96; f++){
    const t=f/96;
    if(studies.includes(look))study(look,t);
    else draw(canvas,look==='print'?'miniature':look,30+120*t,180,.5+t*2);
    if(look==='print') printPass();
    if(f===48)writeFileSync(dir+look+'.jpg',canvas.toBuffer('image/jpeg',91));
    if(!enc.stdin.write(canvas.data()))await once(enc.stdin,'drain');
  }
  enc.stdin.end();
  if((await done)[0]!==0)throw Error('Failed to encode '+look);
}
