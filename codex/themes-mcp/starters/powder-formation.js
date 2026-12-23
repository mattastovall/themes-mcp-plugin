// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "fps": 24,
  "frames": 144,
  "start": 54,
  "seed": 42,
  "labels": {
    "word": "FLOW"
  },
  "controls": [
    {
      "name": "scatter",
      "min": 0,
      "max": 1.4,
      "value": 0.84
    },
    {
      "name": "size",
      "min": 0.5,
      "max": 1.8,
      "value": 1.15
    }
  ],
  "title": "Powder formation",
  "engine": "three"
}
function setup({scene,camera,studio,frame,random,controls,labels,duration}){
  const T=Themes3D.THREE
  studio('#91ffcd',2)
  scene.background=new T.Color('#0b3027')
  camera.position.z=8
  const g=Themes.canvas(400,140).getContext('2d')
  Themes.type(g,labels.word,{x:200,y:13,size:112,weight:900,align:'center',maxWidth:388})
  const mask=g.getImageData(0,0,400,140).data
  const points=[]
  for(let y=0;y<140;y+=2)for(let x=0;x<400;x+=2){
    if(mask[(y*400+x)*4+3]<128)continue
    points.push([(x-200)/120,(70-y)/120,random()*6.28,random()*3,.35+random()])
  }
  const cloud=new T.InstancedMesh(new T.IcosahedronGeometry(.011,1),new T.MeshStandardMaterial({color:'#fff4dc'}),points.length)
  cloud.frustumCulled=false;scene.add(cloud)
  const o=new T.Object3D()
  frame(t=>{
    const spread=controls.scatter*T.MathUtils.smoothstep(Math.abs(t/duration-.5),.08,.46)
    points.forEach(([x,y,a,r,k],i)=>{
      o.position.set(x+spread*r*Math.sin(a+t),y+spread*r*Math.cos(a+t),k*.08+spread*Math.sin(6*a))
      o.scale.setScalar(k*controls.size);o.updateMatrix()
      cloud.setMatrixAt(i,o.matrix)
    })
    cloud.instanceMatrix.needsUpdate=true
  })
}

return {settings,setup}
})()