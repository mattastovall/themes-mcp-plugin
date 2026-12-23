// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 43,
  "seed": 42,
  "labels": {
    "title": "Live input"
  },
  "controls": [
    {
      "name": "timing",
      "min": 0.2,
      "max": 3,
      "value": 1.6
    },
    {
      "name": "zoom",
      "min": 0.6,
      "max": 1.1,
      "value": 0.95
    }
  ],
  "title": "UI demo",
  "engine": "canvas"
}
function setup({g,width,height,controls,labels}){
  const card=Themes.canvas(624,444),c=card.getContext('2d')
  function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  return {draw(t){
    g.fillStyle='#cabfff';g.fillRect(0,0,width,height)
    const u=t-controls.timing
    const progress=Math.min(1,Math.max(0,u/.48))
    const ease=1-(1-progress)**4
    c.clearRect(0,0,624,444);box(0,0,624,444,54,'#f9f8ff')
    Themes.type(c,labels.title,{x:44,y:52,size:44,weight:700,color:'#211841'})
    box(440,43,140,68,36,ease>.5?'#6038e9':'#d6d1eb')
    box(447+ease*72,50,54,54,27,'#fff')
    for(let i=0;i<23;i++){
      const y=(1+Math.cos(i*1.24+Math.sin(t)))*.5
      const h=18+(38+76*ease)*(i%3?.8:1)*y
      box(46+23*i,280-h,13,h*2,7,i<23*ease?'#6748f2':'#d9d6e7')
    }
    Themes.composite(g,card,{x:width/2-312*controls.zoom,y:height/2-222*controls.zoom,width:624*controls.zoom,height:444*controls.zoom})
    g.translate(360+(204-130*Math.min(1,Math.abs(u)))*controls.zoom,640+(-150+365*Math.min(1,Math.abs(u)**2))*controls.zoom)
    g.scale(1-.23*Math.exp(-90*u*u),1-.23*Math.exp(-90*u*u))
    const cursor=new Path2D('M0 0 L15 74 L30 52 L45 82 L60 75 L45 46 L71 45 Z')
    g.lineWidth=6;g.strokeStyle='white';g.stroke(cursor);g.fillStyle='#211841';g.fill(cursor)
  }}
}

return {settings,setup}
})()