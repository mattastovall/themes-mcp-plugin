// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "frames": 720,
  "fps": 24,
  "path": [
    {
      "t": 0,
      "eye": [
        0,
        0,
        7
      ],
      "aim": [
        0,
        0,
        -4
      ]
    },
    {
      "t": 10.799999999999999,
      "eye": [
        0.38,
        -0.25,
        -11
      ],
      "aim": [
        0,
        0,
        -18
      ]
    },
    {
      "t": 21.599999999999998,
      "eye": [
        -0.22,
        0.3,
        -25
      ],
      "aim": [
        0,
        0,
        -30
      ]
    },
    {
      "t": 30,
      "eye": [
        0,
        0,
        -28
      ],
      "aim": [
        0,
        0,
        -30
      ]
    }
  ],
  "seed": 42,
  "controls": [
    {
      "name": "bank",
      "min": -1,
      "max": 1,
      "value": 0
    },
    {
      "name": "lift",
      "min": 0,
      "max": 4,
      "value": 1
    }
  ],
  "start": 180,
  "labels": {},
  "title": "Cinematic flythrough",
  "engine": "three"
}
const T=Themes3D.THREE
const {defineScene, fly, material, particles, distribute, curve}=Themes3D

const setup=defineScene(({scene,camera,studio,frame,path,controls,track,duration})=>{
  studio('#43ffbe')
  scene.background=new T.Color('#061713')
  scene.fog=new T.FogExp2(0x061713,.035)
  const ring=new T.Mesh(new T.TorusGeometry(2,.14,12,64),material('foil','#78978f'))
  const bolts=[]
  for(let i=0;i<10;i++){
    const r=ring.clone()
    r.position.z=-i*3
    scene.add(r)
    for(let j=0;j<8;j++){
      const b=new T.Mesh(new T.BoxGeometry(.25,1.3,.35),material('foil','#bfd5cf'))
      b.rotation.z=j*Math.PI/4+i*.3
      r.add(b)
      bolts.push(b)
    }
  }
  const prize=new T.Mesh(new T.IcosahedronGeometry(.65,1),material('foil','#35ffa7'))
  prize.position.z=-30
  scene.add(prize)
  track('prize',prize)
  const dust=particles(6000,23,'#dffff5',.008)
  dust.points.position.copy(prize.position)
  scene.add(dust.points)
  frame(t=>{
    const u=t/duration
    fly(camera,path,t)
    camera.rotateZ(controls.bank)
    for(const b of bolts){
      const d=camera.position.z-b.parent.position.z
      const r=1.18+T.MathUtils.smoothstep(5-d,0,4)*controls.lift
      b.position.set(-Math.sin(b.rotation.z)*r,Math.cos(b.rotation.z)*r,0)
    }
    prize.rotation.y=u*7
    dust.update(t,.32+T.MathUtils.smoothstep(u,.7,1)*1.1)
  })
})
return {settings,setup}
})()