// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 192,
  "start": 25,
  "seed": 42,
  "labels": {
    "title": "KICK|SNAP|ROLL|HIT"
  },
  "controls": [
    {
      "name": "pulse",
      "min": 0,
      "max": 2,
      "value": 1
    },
    {
      "name": "hue",
      "min": 0,
      "max": 360,
      "value": 228
    }
  ],
  "title": "Music-driven montage",
  "engine": "canvas"
}
function setup({g,frames,fps,width,height,controls,labels}){
  const bpm=120, beat=60/bpm, rate=48000
  const audio=new AudioBuffer({numberOfChannels:1,length:rate*frames/fps,sampleRate:rate})
  const wave=audio.getChannelData(0)
  for(let i=0;i<wave.length;i++){
    const t=i/rate,b=Math.floor(t/beat),u=t-b*beat
    const note=[110,165,220,196,110,146.83,165,246.94][b%8]
    const kick=.29*Math.sin(Math.PI*2*(48*u+1.8*(1-Math.exp(-42*u))))*Math.exp(-16*u)
    wave[i]=kick+.18*Math.sin(2*Math.PI*note*u)*Math.exp(-8*u)*Math.min(1,u*120)
  }
  const words=labels.title.split('|')
  return {audio,draw(t){
    const i=Math.floor(t/beat),phase=t/beat-i
    const ink=i%2?'#191418':'#fff7e8',paper='hsl('+((controls.hue+53*i)%360)+' 80% '+(i%2?72:35)+'%)'
    g.fillStyle=paper;g.fillRect(0,0,width,height)
    g.translate(width/2,height/2)
    g.save();g.rotate(phase*.34+i*.5)
    const radius=255+42*controls.pulse*Math.exp(-phase*6)
    g.fillStyle=ink
    for(let j=0;j<48;j++){g.rotate(Math.PI/24);g.fillRect(-6,radius,12,j%4?38:95)}
    g.restore()
    Themes.type(g,words[i%words.length],{y:-58,color:ink,align:'center',size:118,weight:900,maxWidth:440})
  }}
}

return {settings,setup}
})()