// Replace the geometry and choreography. Time is absolute, including on seek.
window.ThemesExample=(()=>{
  const settings={
    engine:"three", title:"Spatial study", width:800, height:800,
    fps:24, frames:120, start:14, seed:1,
    controls:[{name:"travel",min:.1,max:1,value:.74}]
  }
  function setup({scene,camera,studio,frame,controls,duration}){
    const T=Themes3D.THREE
    studio("#c5e6ff",1.5)
    scene.background=new T.Color("#141827")
    camera.position.set(0,1,8)
    camera.lookAt(0,0,0)
    const body=new T.Mesh(new T.TorusKnotGeometry(.8,.22,192,28),
      new T.MeshStandardMaterial({color:"#e6a765",metalness:.45,roughness:.25}))
    scene.add(body)
    frame(t=>{
      const phase=t*2*Math.PI/duration
      body.position.x=controls.travel*Math.sin(phase)
      body.rotation.set(phase,.32*Math.cos(phase),.25)
    })
  }
  return {settings,setup}
})()
