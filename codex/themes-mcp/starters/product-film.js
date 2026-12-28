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
    F.light(ctx,{color:0x454448,fill:.65,cards:{angle:.3}})
    scene.background=new T.Color(0xe8e2da)
    const brass=F.finish("brushed",0xe6ab5f,{relief:.0005})
    const enamel=F.finish("enamel",0x104749,{relief:0})
    const foot=F.turned([[0,0],[1.15,0],[1.15,.28],[.81,.28],[.81,.06],[0,.06]],brass,.025)
    const shoulder=F.turned([[0,.1],[.795,.1],[.795,.56],[0,.56]],brass,.02)
    const cap=F.turned([[0,0],[.93,0],[.93,.45],[.87,.53],[0,.53]],enamel,.025)
    const index=F.shell(cap,{size:[.085,.012,.35],material:brass})
    index.position.set(0,.531,.61)
    foot.castShadow=foot.receiveShadow=cap.castShadow=true
    shoulder.castShadow=shoulder.receiveShadow=true
    scene.add(foot,shoulder,cap)
    // Check whole-product framing at hero poses with F.clearance(camera,cap).
    // For a curved approved label use await F.wrap(cap,dataURL,.932,width,height).
    // This printed arc travels with the moving cap. Read the entire name
    // before it rotates away. Width is arc length in local scene units.
    const name=F.lettering(cap,{text:"TURN",width:.86,height:.22,radius:.934,
      inset:.016,color:0xffe1ab,weight:800,readAt:[12,30,45]})
    name.position.y=.235
    const turn=F.curve([[0,0],[1.7,0],[2.05,-.12],[2.34,.52,4],[2.65,Math.PI/2]])
    const eye=F.curve([[0,[3,4,5]],[2.3,[.6,2.4,4]],[4,[1,3.6,4.8]],[6,[3,3,5]]])
    const aim=F.curve([[0,[0,1.2,0]],[2.3,[0,.7,0]],[6,[0,.5,0]]])
    // Deliberate insert on engagement. The spindle keeps turning under the new lens.
    const shoot=F.lens(camera,{eye,aim,fov:t=>t<56/24||t>=92/24?37:24})
    // Track the visible base rim. A diameter attached to the spinning
    // cap would foreshorten as it turns and falsely signal a pullback.
    const rim=[foot,[-1.15,.19,0],[1.15,.19,0]]
    const path=F.curve([[2.3,[.5,.82,1.16,0]],[3.25,[.5,.81,1.08,0]],
      [4.35,[.5,.73,.71,0]],[6,[.5,.68,.58,0]]])
    const release=F.follow(camera,shoot,rim,path)
    const impact=27,launch=impact/settings.fps-Math.sqrt(2*1.03/5)
    // The sprung shoulder moves inside a bored base. Keep the lens on
    // the housing so the viewer can see the contact and compression.
    const recoil=F.impact({frame:impact,fps:settings.fps,speed:Math.sqrt(2*5*1.03),
      mass:1,load:2,hz:2.8,decay:8,restitution:.16})
    const approach=F.dolly(camera,{aim:[0,.83,0],fov:37,
      keys:[[-.3,4.8,38,26,.48,.56],[1.3,3.1,18,16,.5,.54],[2.7,2.5,2,22,.52,.5]]})
    const play=F.sequence(camera,{fps:settings.fps,frames:settings.frames,
      contacts:[{name:'Cap seats on shoulder',frame:impact,a:[cap,[0,0,.76]],b:[shoulder,[0,.56,.76]],tolerance:.002}],
      shots:settings.shots.map((shot,i)=>({...shot,shoot:i===0 ? approach : release,
        // Carry the pullback through the second edit. Keep the first insert sharp.
        ...(i===2 ? {match:{from:rim,to:rim,blend:.65}} : {})
      })),
      pose(t){
        renderer.toneMappingExposure=controls.exposure
        cap.rotation.y=turn(t)-Math.PI/2*F.settle(t-3.65,1.6,7)
        shoulder.position.y=-controls.throw*recoil(t).offset
        cap.position.y=.56+shoulder.position.y+controls.throw*(F.drop(t-launch,1.03,5,.16)+.56*F.settle(t-4.12,1.5,6))
      }
    })
    frame(play)
  }
  return {settings,setup}
})()
