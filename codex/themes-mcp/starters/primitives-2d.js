// Replace the drawing, palette and timing. Times are seconds.
window.ThemesExample=(()=>{
  const settings={
    engine:"canvas", title:"Canvas study", width:960, height:540,
    fps:24, frames:120, start:10, seed:1,
    controls:[{name:"travel",min:.1,max:1,value:.74}]
  }
  function setup({g,width,height,controls,frames,fps}){
    const unit=Math.min(width,height)
    return {draw(t){
      const phase=t*2*Math.PI*fps/frames
      const x=width/2+Math.sin(phase)*width*.34*controls.travel
      g.fillStyle="#101820"
      g.fillRect(0,0,width,height)
      g.fillStyle="#72dbcf"
      g.beginPath()
      g.arc(x,height/2,unit*.105,0,Math.PI*2)
      g.fill()
    }}
  }
  return {settings,setup}
})()
