// Edit settings and setup here. Save and refresh.
window.ThemesExample=(()=>{
const settings={
  "frames": 720,
  "fps": 24,
  "shots": [
    {
      "start": 0,
      "name": "Scan and chase",
      "subjects": []
    },
    {
      "start": 288,
      "name": "Powder",
      "subjects": [
        "powder"
      ]
    },
    {
      "start": 432,
      "name": "Inspection",
      "subjects": [
        "tablet"
      ]
    },
    {
      "start": 552,
      "name": "Escape",
      "subjects": [
        "lid"
      ]
    },
    {
      "start": 624,
      "name": "Packshot",
      "subjects": [
        "lid"
      ]
    }
  ],
  "path": [
    {
      "t": 0,
      "eye": [
        -5,
        2.7,
        65
      ],
      "aim": [
        0,
        1,
        58
      ],
      "roll": -0.4886921905584123,
      "cut": true,
      "fov": 53.13
    },
    {
      "t": 1.9,
      "eye": [
        1,
        -1.3,
        81
      ],
      "aim": [
        0,
        0,
        58
      ],
      "roll": -0.05235987755982988,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 3.15,
      "eye": [
        4,
        -2,
        72
      ],
      "aim": [
        0,
        0.36,
        58
      ],
      "roll": 0.12217304763960307,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 4.7,
      "eye": [
        -2,
        1,
        69
      ],
      "aim": [
        0,
        -0.32,
        58
      ],
      "roll": -0.05235987755982988,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 5.93,
      "eye": [
        -6,
        2,
        78
      ],
      "aim": [
        0,
        0,
        58
      ],
      "roll": -0.17453292519943295,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 6.7,
      "eye": [
        -4,
        1.16,
        82
      ],
      "aim": [
        0,
        0,
        58
      ],
      "roll": -0.10471975511965977,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 7.48,
      "eye": [
        -1,
        -0.32,
        76
      ],
      "aim": [
        -0.4,
        0.1,
        58
      ],
      "roll": 0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 8,
      "eye": [
        0.2,
        -0.72,
        66
      ],
      "aim": [
        -0.42,
        0.46,
        53
      ],
      "roll": 0.17453292519943295,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 8.96,
      "eye": [
        -0.65,
        0.6,
        49
      ],
      "aim": [
        0.55,
        0.38,
        37
      ],
      "roll": -0.19198621771937624,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 9.96,
      "eye": [
        0.87,
        0.1,
        29
      ],
      "aim": [
        -0.22,
        -0.72,
        18
      ],
      "roll": 0.15707963267948966,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 10.72,
      "eye": [
        -1.81,
        0.36,
        15.8
      ],
      "aim": [
        -0.44,
        -1.08,
        1
      ],
      "roll": 0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 11.25,
      "eye": [
        -2.62,
        -0.7,
        9.25
      ],
      "aim": [
        -0.96,
        -2.67,
        1.42
      ],
      "roll": -0.08726646259971647,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 11.76,
      "eye": [
        -1.21,
        -2.38,
        4.44
      ],
      "aim": [
        -0.98,
        -2.86,
        1.42
      ],
      "roll": -0.03490658503988659,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 11.999,
      "eye": [
        -0.98,
        -2.76,
        1.94
      ],
      "aim": [
        -0.98,
        -2.86,
        1.42
      ],
      "roll": 0,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 12,
      "eye": [
        80,
        0.07463942690621408,
        1.067393533778012
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": 0,
      "cut": true,
      "fov": 53.13
    },
    {
      "t": 12.9,
      "eye": [
        77.65116781026316,
        1.6810524493997139,
        4.609842731246184
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": -0.24434609527920614,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 14.32,
      "eye": [
        78.32227735786243,
        0.990797761883849,
        7.8930644575541695
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": -0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 15.7,
      "eye": [
        82.06167443854106,
        -0.8018328332784551,
        8.93009309116893
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": 0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 16.75,
      "eye": [
        84.03122633471591,
        -2.3423488173621014,
        5.976538819090473
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": 0.24434609527920614,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 17.999,
      "eye": [
        76.47425198672519,
        2.346642387316777,
        8.72653255611511
      ],
      "aim": [
        80,
        0,
        0
      ],
      "roll": -0.17453292519943295,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 18,
      "eye": [
        -2.4583997799646835,
        1.132194471406445,
        5.713584722526976
      ],
      "aim": [
        -0.98,
        0,
        1.42
      ],
      "roll": -0.17453292519943295,
      "cut": true,
      "fov": 53.13
    },
    {
      "t": 19.5,
      "eye": [
        -4.761681186406262,
        0.8807935502200436,
        7.026572922324877
      ],
      "aim": [
        -0.98,
        0.17,
        1.42
      ],
      "roll": -0.03490658503988659,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 21.3,
      "eye": [
        0.21148589175370391,
        1.764631904720381,
        7.680583005398633
      ],
      "aim": [
        -0.75,
        1.55,
        1.61
      ],
      "roll": 0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 22.25,
      "eye": [
        1.8937277677863544,
        2.3365123278597784,
        7.4354494189008165
      ],
      "aim": [
        -0.74,
        1.77,
        1.52
      ],
      "roll": 0.017453292519943295,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 22.999,
      "eye": [
        0.5986417310992982,
        2.8228629785336277,
        8.38526915351264
      ],
      "aim": [
        -0.73,
        1.72,
        1.55
      ],
      "roll": -0.06981317007977318,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 23,
      "eye": [
        2.5,
        0.6,
        12
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": -0.06981317007977318,
      "cut": true,
      "fov": 53.13
    },
    {
      "t": 23.375,
      "eye": [
        2.33515625,
        0.5274687499999999,
        15.6265625
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": -0.04909829352016548,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 23.75,
      "eye": [
        2.04375,
        0.39925,
        22.0375
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": -0.012479104151759455,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 24.125,
      "eye": [
        1.6679687499999998,
        0.23390624999999987,
        30.304687500000004
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.03474296042251215,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 24.5,
      "eye": [
        1.25,
        0.04999999999999993,
        39.5
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.08726646259971647,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 24.875,
      "eye": [
        0.8320312499999999,
        -0.13390625000000012,
        48.6953125
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.13978996477692085,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 25.25,
      "eye": [
        0.4562499999999997,
        -0.29925000000000024,
        56.962500000000006
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.18701202935119246,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 25.625,
      "eye": [
        0.16484374999999996,
        -0.4274687500000002,
        63.3734375
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.22363121871959843,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 25.999,
      "eye": [
        0,
        -0.5000000000000001,
        67
      ],
      "aim": [
        0,
        -0.4,
        0
      ],
      "roll": 0.24434609527920614,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 26,
      "eye": [
        4.106028854726328,
        2.3039657722280222,
        16.46838224308438
      ],
      "aim": [
        0,
        0.22,
        0
      ],
      "roll": 0.12217304763960307,
      "cut": true,
      "fov": 53.13
    },
    {
      "t": 28.42,
      "eye": [
        -0.8791101517516607,
        0.483200428146363,
        16.774420969142927
      ],
      "aim": [
        0,
        0.19,
        0
      ],
      "roll": 0,
      "cut": false,
      "fov": 53.13
    },
    {
      "t": 30,
      "eye": [
        -3.6128896665918893,
        -1.0030792272804177,
        15.649144427293296
      ],
      "aim": [
        0,
        0.12,
        0
      ],
      "roll": -0.05235987755982988,
      "cut": false,
      "fov": 53.13
    }
  ],
  "seed": 230,
  "controls": [
    {
      "name": "bank",
      "min": -0.5,
      "max": 0.5,
      "value": 0
    },
    {
      "name": "zoom",
      "min": 0.7,
      "max": 1.4,
      "value": 1
    },
    {
      "name": "spread",
      "min": 0.6,
      "max": 1.4,
      "value": 1
    }
  ],
  "start": 348,
  "labels": {
    "brand": "ARC",
    "ingredient": "FORMULA",
    "url": "ARC.com"
  },
  "title": "Heist",
  "engine": "three"
}
const T=Themes3D.THREE
const {defineScene,curve,rail,cloner,field}=Themes3D
const setup=defineScene(async ({scene, camera, controls, labels, frame, track, random, hasElement, element, path, duration})=>{
 const brand=labels.brand??"ARC", ingredient=labels.ingredient??"FORMULA", url=labels.url??"ARC.com"
 const {sin,cos,PI,sqrt}=Math, rad=PI/180
 const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
 const place=(o,parent,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o}
 const group=(p,...xyz)=>place(new T.Group(),p,...xyz)
 const lit=(color,metalness=0,roughness=.58)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const flat=color=>new T.MeshBasicMaterial({color})
 const black=lit(0x171920,.18,.44), silver=lit(0x879199,.52,.31), white=lit(0xfffbf1), ink=flat(0x17191d)
 const mesh=(g,m,p,...xyz)=>place(new T.Mesh(g,m),p,...xyz)
 const box=(p,m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z)
 const disc=(p,m,r,h,y)=>mesh(new T.CylinderGeometry(r,r,h,128),m,p,0,y,0)
 const ring=(p,m,r,w,y)=>{const o=mesh(new T.TorusGeometry(r,w,12,192),m,p,0,y,0);o.rotation.x=-PI/2;return o}
 const label=(p,text,x,y,z,h,color='#ffffff',face='Arial',weight='bold',ratio=1)=>{
   const c=document.createElement('canvas'),g=c.getContext('2d')
   const font=weight+' 112px '+face;g.font=font;c.width=Math.ceil(g.measureText(text).width)+12;c.height=142
   g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;if(text===brand&&weight==='900'){g.lineJoin='round';g.lineWidth=10;g.strokeStyle=color;g.strokeText(text,c.width/2,75)};g.fillText(text,c.width/2,75)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   return mesh(new T.PlaneGeometry(h*c.width/142*ratio,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}),p,x,y,z)
 }
 const dial=(p,r,n,y,major,minor)=>{
   for(let j=0;j<n;j++){
     const a=2*PI*j/n
     box(p,j%5?minor:major,r*sin(a),y,-r*cos(a),r*.013,.026,r*(j%5?.053:.108)).rotation.y=-a
   }
 }
 const key=place(new T.DirectionalLight(0xfff8ef,1.85),scene,-5,10,7)
 scene.add(new T.HemisphereLight(0xfffcf8,0xc3c6cb,1.75))
 place(new T.DirectionalLight(0xbcd9ff,1.3),scene,4,3,-5)
 const product=group(scene),base=group(product),lid=group(product)
 const tablet=group(product)
 const shell=lit(0x242831,.12,.55)
 const turn=(p,m,profile)=>mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),256),m,p)
 if(hasElement('tin')){
   const tin=await element('tin')
   for(const [part,target] of [['Base',base],['Lid',lid]]){
     const node=tin.scene.getObjectByName(part)
     if(!node)throw Error("Tin needs Base and Lid nodes in closed pose")
     tin.scene.updateMatrixWorld(true);target.attach(node)
   }
 }else{
   turn(base,shell,[[0,0],[3.05,0],[3.13,.018],[3.18,.07],[3.2,.15],[3.2,1.12],[3.18,1.18],[3.12,1.21],[3,1.22],[3,1.57],[2.99,1.61],[2.96,1.63],[2.91,1.63],[2.88,1.6],[2.87,1.56],[2.87,.29],[2.84,.23],[2.76,.2],[0,.2]])
   for(const y of [1.26,1.39,1.53])ring(base,black,3,.046,y)
   ring(base,black,3.17,.14,.16)
   turn(lid,black,[[3.05,1.22],[3.17,1.22],[3.22,1.28],[3.22,1.89],[3.2,1.97],[3.13,2.02],[3.02,2.04],[0,2.04],[0,1.87],[3.04,1.87],[3.05,1.22]])
   const top=group(lid,0,2.05,0);top.rotation.x=-PI/2
   label(top,brand,0,.46,0,1.94,'#f2f2ee','Arial','900',1.28)
   label(top,'RX ONLY',1.48,-.34,0,.29)
   label(top,ingredient,-1.26,-.32,0,.22)
   label(top,'S U B L I N G U A L',0,-1.74,0,.19,'#e0e1e1')
   label(top,'Tablets',0,-1.99,0,.16,'#dedddd')
   for(const [text,a,w,h] of [[brand,0,2.38,.84],['RX ONLY',.95,1.5,.36],[brand,PI,2.38,.84]]){
     const o=label(base,text,0,.65,0,h)
     o.geometry=new T.CylinderGeometry(3.209,3.209,h,60,1,true,a-w/6.4,w/3.2)
     if(text===brand){const b=label(base,text,0,0,0,h,'white','Arial','900');o.material=b.material;b.removeFromParent()}
   }
 }
 if(hasElement('tablet'))tablet.add((await element("tablet")).scene)
 else{
   turn(tablet,white,[[0,-.22],[.51,-.22],[.59,-.2],[.636,-.16],[.65,-.12],[.65,.12],[.636,.16],[.59,.20],[.51,.22],[0,.22]])
   const stamp=group(tablet,0,.222,0);stamp.rotation.x=-PI/2
   label(stamp,brand,0,-.012,.001,.42,'#aaa9a4','Arial','900',1.24)
   label(stamp,brand,0,.012,.002,.42,'#eeeae0','Arial','900',1.24)
 }
 track("base",base);track("lid",lid);track("tablet",tablet)
 const routes=path.reduce((all,k)=>{if(k.cut||!all.length)all.push([]);all.at(-1).push(k);return all},[]).map(keys=>({start:keys[0].t,move:rail(keys)}))
 frame(time=>{
   const t=time
   routes.filter(r=>r.start<=t).at(-1).move(camera,t)
   camera.rotateZ(controls.bank);camera.zoom=controls.zoom
 })

 scene.background=new T.Color(0x0d171b)
 const petrol=lit(0x232d32,.42),neon=flat(0x51ffa2),steel=lit(0x47515a,.45)
 const panel=(p,x,y,z)=>{const o=group(p,x,y,z);o.rotation.x=PI/2;return o}
 const gate=group(scene),lock=panel(gate,0,0,0)
 for(const [r,y,m] of [[6.25,0,steel],[5.4,.17,silver],[5.25,.26,black],[4.12,.34,steel],[4,.4,petrol]])disc(lock,m,r,.2,y)
 dial(lock,4.7,60,.38,neon,silver)
 for(let i=0;i<16;i++){const a=i*PI/8;const b=disc(lock,silver,.16,.2,.15);b.position.x=5.8*sin(a);b.position.z=5.8*cos(a)}
 label(gate,"C A F F E I N E",0,1.61,.53,.42)
 const name=label(gate,brand,0,0,.54,2.04),mg=label(gate,"0 mg",0,0,.54,1.72,'#50ff9c')
 const again=label(gate,'Run it again.',0,-1.46,.54,.58)
 const sweep=box(gate,neon,0,0,.62,6.1,.04,.04)
 for(let i=-11;i<=11;i++)box(gate,silver,i*.16,-2.14,.54,.056,.08+.36*Math.abs(sin(i*.81)),.025)
 const tunnel=group(scene),rotors=[],bolts=[]
 for(let i=0;i<12;i++){
   const rotor=panel(tunnel,0,0,56-i*4.9);rotors.push(rotor)
   ring(rotor,steel,6.4,.54,0);ring(rotor,black,5.92,.25,.44);ring(rotor,silver,5.65,.08,.53)
   for(let j=0;j<12;j++){
     const a=j*PI/6,x=6.05*sin(a),z=-6.05*cos(a)
     box(rotor,j%3===0?silver:petrol,x,.78,z,.77,.45,1.19).rotation.y=-a
     const b=disc(rotor,silver,.21,.28,1.06);b.position.x=x;b.position.z=z
     box(rotor,neon,x,1.21,z,.18,.018,.034).rotation.y=-a
   }
 }
 for(const [z,at] of [[49,8.72],[31,9.57],[14,10.43]]){
   for(let j=0;j<4;j++){
     const pivot=group(tunnel,0,0,z);pivot.rotation.z=PI*j/2+at
     const bolt=group(pivot)
     box(bolt,steel,0,0,0,1.2,8,.95);box(bolt,silver,0,-3.42,.57,1.36,.79,.32)
     box(bolt,neon,0,0,.49,.06,6,.06);bolts.push({bolt,at})
   }
 }
 const scanner=mesh(new T.SphereGeometry(.27),neon,scene)
 box(scanner,neon,0,0,5,.044,.044,10)
 const display=group(scene)
 display.add(product);product.rotation.x=PI/2;product.position.z=-2
 display.add(base);base.rotation.x=.12;base.scale.set(1.2,.92,1.2);base.position.set(0,-4.95,.05)
 product.rotation.order="ZXY";product.rotation.z=.13
 disc(panel(display,0,0,-5.65),steel,5,.2,0)
 for(let i=0;i<6;i++){const beam=box(display,flat(0x36b78a),0,(i%3-1)*.75,-1.1,25,.015,.02);beam.rotation.z=(i<3?1:-1)*(.42+.04*(i%3))}
 const end=label(display,url,0,4.63,1.35,.99)
 for(let i=0;i<4;i++)ring(panel(display,0,0,-5.1),steel,4.8+i*.68,.27,0)
 // The tablet leaves the pack and gets an independent inspection stage.
 scene.add(tablet)
 const tray=group(scene),face=panel(tray,0,0,0)
 box(tray,petrol,0,0,-.5,24,24,.2)
 for(const r of [1.13,1.33,1.81,2.08])ring(face,steel,r,.009,-.21)
 dial(face,1.24,60,-.2,neon,silver)
 const water=label(tray,'No water needed.',0,-1.65,0,.328)
 const powder=group(scene,80,0,0)
 box(powder,lit(0x0c352b),0,0,-14,120,120,1)
 const word=label(powder,ingredient,0,0,0,.66)
 const layers=Array.from({length:6300},(_,i)=>{
   const a=random()*PI*2,r=2.22*sqrt(random()),u=random(),k=i%10
   const theta=PI*k/5+2.8*u+.3*(random()-.5),rr=1.95+u*u*3.9+.5*(random()-.5)
   const start=new T.Vector3(r*sin(a),r*cos(a),random()-.5)
   const finish=new T.Vector3(rr*sin(theta),rr*cos(theta),.95*sin(3*theta+u*3)+2.2*(u-.5)+.55*(random()-.5))
   return {start,finish,k,size:.022+.065*random()**3}
 })
 const grainGeometry=new T.IcosahedronGeometry(1)
 grainGeometry.setAttribute('normal',grainGeometry.attributes.position.clone())
 const grains=cloner(new T.Mesh(grainGeometry,white),layers.length,(o,i,t)=>{
   const {start,finish,k,size}=layers[i]
   const w=ease(t,12.12+.039*k,13.94+.047*k)-ease(t,16.23+.034*k,17.81+.016*k)
   o.position.copy(start).lerp(finish,w*controls.spread)
   o.position.applyEuler(new T.Euler(.12*sin(t*1.7+k)*w,.1*cos(k+t)*w,(t-12)*(.54+.024*k)))
   o.scale.setScalar(size*(1-.35*w))
 })
 powder.add(grains.instances)
 track('gate',gate);track('powder',word);track('tray',tray)
 frame(time=>{
   const t=time*30/duration,S=(a,b)=>ease(t,a,b),u=S(6.93,7.94)
   gate.position.set(15*u,0,58-u);gate.rotation.z=-1.4*u
   name.visible=t<3||t>=4.5&&t<6;mg.visible=!name.visible;again.visible=t>=4.125&&t<6
   sweep.position.y=2.74-5.48*S(.35,2.95)+5.48*S(4.53,5.96)
   tunnel.visible=t<12||t>=23&&t<26
   gate.visible=t<8
   rotors.forEach((o,j)=>o.rotation.y=j*.56+(-1)**j*(.12*t+1.62*S(7.16+j*.4,9.46+j*.44)))
   bolts.forEach(({bolt,at})=>bolt.position.y=4.45+4.7*S(at-.66,at+.11))
   scanner.visible=t>7.46&&t<11.12
   scanner.position.set(1.24*sin(.123*(75-18*(t-7)))+20*S(10.25,11.18),cos(.143*(75-18*(t-7))),75-17.1*(t-7))
   powder.visible=t>=12&&t<18
   if(powder.visible)grains.update(t)
   word.scale.setScalar(S(13.34,14.35)-S(16.26,16.98))
   tray.visible=t>=18&&t<23;water.visible=t>19.2&&t<22.88
   display.visible=t<12||t>=23;end.visible=t>=26
   const v=S(19.42,21.15)-S(23.05,23.75)
   tablet.position.set(-.98+.23*v,(tray.visible?0:-2.86)+1.71*v,1.42+.46*v)
   tablet.rotation.set(1.37+.14*v,.12-.55*v,-.04,'YZX')
   tablet.visible=!powder.visible
   tray.position.copy(tablet.position);tray.position.z-=.31;tray.rotation.z=.49*S(18,23)
 })
})
return {settings,setup}
})()