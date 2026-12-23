// Replace this mechanism, framing and rhythm. Keep only techniques the product needs.
window.ThemesExample=(()=>{
  const settings={
    engine:"three", title:"Quarter turn", width:720, height:720,
    fps:24, frames:144, start:16, seed:19,
    shots:[{name:"Seat",start:0},{name:"Engage",start:56},{name:"Release",start:92}],
    controls:[{name:"throw",min:.3,max:1.4,value:1},{name:"exposure",min:.6,max:1.7,value:1}]
  }
  function setup(ctx){
    const T=Themes3D.THREE,F=ThemesFilm
    const {scene,camera,renderer,controls,frame}=ctx
    F.light(ctx,{color:0x454448,fill:.55})
    scene.background=new T.Color(0xe8e2da)
    const brass=F.surface("metal",{color:0xe6ab5f})
    const enamel=F.surface("lacquer",{color:0x104749})
    const foot=F.turned([[0,0],[1.15,0],[1.15,.28],[.79,.28],[.79,.56],[0,.56]],brass,.045)
    const cap=F.turned([[0,0],[.93,0],[.93,.45],[.87,.53],[0,.53]],enamel,.025)
    const index=new T.Mesh(new T.BoxGeometry(.085,.012,.35),brass)
    index.position.set(0,.531,.61)
    cap.add(index)
    foot.castShadow=foot.receiveShadow=cap.castShadow=true
    scene.add(foot,cap)
    // Check whole-product framing at hero poses with F.clearance(camera,cap).
    // For a curved approved label use await F.wrap(cap,dataURL,.932,width,height).
    const turn=F.curve([[0,0],[1.7,0],[2.05,-.12],[2.34,.52,4],[2.65,Math.PI/2]])
    const eye=F.curve([[0,[3,4,5]],[2.3,[.6,2.4,4]],[4,[1,3.6,4.8]],[6,[3,3,5]]])
    const aim=F.curve([[0,[0,1.2,0]],[2.3,[0,.7,0]],[6,[0,.5,0]]])
    // Deliberate insert on engagement. The spindle keeps turning under the new lens.
    const shoot=F.lens(camera,{eye,aim,fov:t=>t<56/24||t>=92/24?37:24})
    frame(t=>{
      renderer.toneMappingExposure=controls.exposure
      cap.rotation.y=turn(t)-Math.PI/2*F.settle(t-3.65,1.6,7)
      cap.position.y=.56+controls.throw*(F.drop(t-.45,1.03,5,.16)+.56*F.settle(t-4.12,1.5,6))
      shoot(t)
    })
  }
  return {settings,setup}
})()
