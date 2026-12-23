// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 24,
  "seed": 42,
  "labels": {},
  "controls": [
    {
      "name": "hue",
      "min": 0,
      "max": 1,
      "value": 0.055
    },
    {
      "name": "finish",
      "min": 0.06,
      "max": 1,
      "value": 0.3
    },
    {
      "name": "open",
      "min": 0,
      "max": 1.6,
      "value": 0.35
    }
  ],
  "title": "Interactive configurator",
  "engine": "three"
}
function setup({scene,camera,frame,controls,studio}){
  const T=Themes3D.THREE
  studio('#fbffeb',1.55)
  scene.background=new T.Color('#d7d8cc')
  camera.position.set(0,2,7.4)
  camera.lookAt(0,0,0)
  const glaze=new T.MeshStandardMaterial({metalness:.32})
  const hinge=new T.Group(),cup=new T.Group()
  cup.add(hinge);scene.add(cup)
  const profile=[[0,-1.22],[.76,-1.22],[.86,-1.16],[.94,1.08],[.91,1.13],[.84,1.1],[.76,-1.06],[0,-1.06]]
  cup.add(new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),144),glaze))
  const handle=new T.Mesh(new T.TorusGeometry(.62,.115,24,96,Math.PI),glaze)
  handle.position.x=.84;handle.rotation.z=-Math.PI/2;cup.add(handle)
  const lid=new T.Mesh(new T.CylinderGeometry(.96,.96,.12,128),glaze)
  hinge.position.set(0,1.2,-.9);lid.position.z=.9;hinge.add(lid)
  frame(t=>{
    cup.rotation.set(.15,.42*Math.sin(t),-.12)
    glaze.color.setHSL(controls.hue,.7,.44)
    glaze.roughness=controls.finish
    hinge.rotation.x=-controls.open
  })
}

return {settings,setup}
})()