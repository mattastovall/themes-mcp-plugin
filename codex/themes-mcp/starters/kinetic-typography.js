// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 26,
  "seed": 42,
  "labels": {
    "title": "MAKE|IT|MOVE"
  },
  "controls": [
    {
      "name": "stagger",
      "min": 0.1,
      "max": 0.9,
      "value": 0.38
    },
    {
      "name": "scale",
      "min": 0.5,
      "max": 1.02,
      "value": 1
    }
  ],
  "title": "Kinetic typography",
  "engine": "canvas"
}
function setup({g,labels,controls,width,height}){
  const words=labels.title.split('|')
  return {draw(t){
    g.fillStyle='#171914';g.fillRect(0,0,width,height)
    g.translate(48,410);g.scale(controls.scale,controls.scale)
    words.forEach((word,i)=>{
      const u=Math.max(0,Math.min(1,(t-i*controls.stagger)/.64))
      const y=i*158
      g.save();g.beginPath();g.rect(-6,y-78,668,156);g.clip()
      Themes.type(g,word,{y:y-80+160*(1-u)**4,size:150,weight:900,color:i===1?'#d6ff53':'#f2efdf',maxWidth:612})
      g.restore()
    })
    g.fillStyle='#d6ff53';g.fillRect(0,430,Math.min(1,t/2.4)*606,8)
  }}
}

return {settings,setup}
})()