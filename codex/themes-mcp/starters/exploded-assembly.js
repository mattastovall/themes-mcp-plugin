// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 65,
  "seed": 42,
  "labels": {},
  "controls": [
    {
      "name": "gap",
      "min": 0,
      "max": 0.7,
      "value": 0.44
    },
    {
      "name": "tilt",
      "min": -0.3,
      "max": 0.7,
      "value": 0.12
    }
  ],
  "title": "Exploded assembly",
  "engine": "three"
}
function setup({scene,camera,studio,controls,frame,duration}){
  const T=Themes3D.THREE
  studio('#b3d9ff',1.65)
  scene.background=new T.Color('#c1cccf')
  camera.position.set(0,2,9)
  camera.lookAt(0,0,0)
  const axis=new T.Group()
  scene.add(axis)
  const parts=[1.05,1.17,1.12,1.22,1.12,1.17,1.05].map((r,i)=>{
    const ring=new T.Mesh(new T.CylinderGeometry(r,r,i%2?.28:.16,128), new T.MeshStandardMaterial({
      color:i===3?'#f75c21':i%2?'#192d3e':'#879299',metalness:.58,roughness:.28
    }))
    axis.add(ring)
    const seal=new T.Mesh(new T.TorusGeometry(r*.85,.025,10,96),new T.MeshStandardMaterial({color:'#fffce8'}))
    seal.rotation.x=-Math.PI/2;seal.position.y=i%2?.15:.09
    ring.add(seal)
    return ring
  })
  frame(t=>{
    axis.rotation.set(controls.tilt,t*.62,.26)
    const u=1-Math.abs(2*t/duration-1)
    parts.forEach((ring,i)=>{
      const f=T.MathUtils.smoothstep(u,.04*Math.abs(i-3),.78)
      ring.position.y=(i-3)*(.225+controls.gap*f)
    })
  })
}

return {settings,setup}
})()