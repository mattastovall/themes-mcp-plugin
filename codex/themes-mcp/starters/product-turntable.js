// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 18,
  "seed": 42,
  "labels": {},
  "controls": [
    {
      "name": "tilt",
      "min": -0.45,
      "max": 1,
      "value": 0.27
    },
    {
      "name": "turn",
      "min": -3.14,
      "max": 3.14,
      "value": 0.5
    }
  ],
  "title": "Product turntable",
  "engine": "three"
}
function setup({scene,camera,studio,controls,frame,duration}){
  const T=Themes3D.THREE
  studio('#ffd2b5',1.4)
  scene.background=new T.Color('#342924')
  camera.position.set(0,1.8,8)
  camera.lookAt(0,0,0)
  const product=new T.Group()
  scene.add(product)
  const finish=(color,metalness)=>new T.MeshStandardMaterial({color,metalness,roughness:.32})
  function ring(radius,height,y,material){
    const o=new T.Mesh(new T.CylinderGeometry(radius,radius,height,160),material)
    product.add(o);o.position.y=y
  }
  const bronze=finish('#bb7040',.7),black=finish('#322621',.34)
  ring(1.45,1,-.26,black)
  ring(1.458,.035,.25,bronze)
  ring(1.46,.52,.53,bronze)
  ring(1.34,.04,.8,black)
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20
    const mark=new T.Mesh(new T.BoxGeometry(i%10?.013:.048,i%10?.16:.44,.02),bronze)
    mark.position.set(Math.sin(a)*1.45,-.22,Math.cos(a)*1.45)
    mark.rotation.y=a
    product.add(mark)
  }
  frame(t=>product.rotation.set(controls.tilt,2*Math.PI*t/duration+controls.turn,-.22))
}

return {settings,setup}
})()