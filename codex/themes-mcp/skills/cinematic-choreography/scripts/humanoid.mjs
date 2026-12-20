// The input is a fresh GLTFLoader scene for one actor. Scene coordinates are
// right-handed Y-up. Authored vectors follow the cinematic contract (Z-up).
export function humanoid(THREE, scene, actor) {
  const {Vector3: V, Quaternion: Q, MathUtils: {degToRad: rad}} = THREE;
  const bones = {};
  scene.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh && o.material?.name === 'Shirt') {
      o.material = o.material.clone();
      o.material.color.set(actor.color);
    }
  });
  const bone = n => {
    if (!Object.hasOwn(bones,n)) throw Error('Missing bone ' + n);
    return bones[n];
  };
  const rest = new Map(Object.values(bones).map(b=>[b,b.quaternion.clone()]));
  const X = new V(1,0,0), Y = new V(0,1,0), Z = new V(0,0,1);
  const vec = ([x,y,z]) => new V(x,z,-y);
  const pos = b => b.getWorldPosition(new V());
  function rotate(b, delta) {
    const parent = b.parent.getWorldQuaternion(new Q());
    b.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent)).normalize();
  }
  function turn(b,axis,degrees) {
    rotate(b,new Q().setFromAxisAngle(axis,rad(degrees)));
  }
  function aim(b,child,point) {
    const origin = pos(b);
    rotate(b,new Q().setFromUnitVectors(pos(child).sub(origin).normalize(),point.clone().sub(origin).normalize()));
  }
  function solve(a,b,c,target,pole) {
    const base = pos(a), l1 = base.distanceTo(pos(b)), l2 = pos(b).distanceTo(pos(c));
    const axis = target.clone().sub(base), distance = axis.length();
    if (distance > l1+l2+1e-5 || distance < Math.abs(l1-l2)+1e-5)
      throw Error(actor.id+' cannot reach '+c.name+' at '+target.toArray()+'; move the shoulder or hip closer');
    axis.normalize();
    pole.addScaledVector(axis,-pole.dot(axis));
    if (pole.lengthSq()<1e-8) throw Error('Ambiguous elbow/knee pole');
    const along = (l1*l1-l2*l2+distance*distance)/(2*distance);
    const joint = base.addScaledVector(axis,along).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,l1*l1-along*along)));
    aim(a,b,joint);
    aim(b,c,target);
  }
  const root = bone('root');
  const targets = {head:bone('Head'),leftWrist:bone('hand_l'),rightWrist:bone('hand_r'),
    leftAnkle:bone('foot_l'),rightAnkle:bone('foot_r')};
  function sample(frame) {
    const keys = actor.poses;
    const i = keys.findIndex(k=>k.frame>frame);
    const a = keys[i<0?keys.length-1:Math.max(0,i-1)], b = i<0?a:keys[i];
    const t = a===b?0:(frame-a.frame)/(b.frame-a.frame);
    const value = (key,fallback=0) => THREE.MathUtils.lerp(a[key]??fallback,b[key]??fallback,t);
    const point = key => vec(a[key]).lerp(vec(b[key]),t);
    for (const [o,q] of rest) o.quaternion.copy(q);
    root.position.set(0,0,0);
    root.scale.setScalar(1);
    turn(bone('spine_01'),X,value('lean')*.4);
    turn(bone('spine_03'),X,value('lean')*.6);
    turn(bone('neck_01'),Y,(value('gaze',.5)-.5)*30);
    turn(bone('Head'),Y,(value('gaze',.5)-.5)*55);
    turn(bone('Head'),X,value('nod'));
    for (const [side,sign,label] of [['l',1,'left'],['r',-1,'right']]) {
      const joint = name => bone(name+'_'+side);
      const arm=joint('upperarm'), fore=joint('lowerarm'), wrist=joint('hand');
      const thigh=joint('thigh'), calf=joint('calf'), foot=joint('foot');
      const handKey=label+'Wrist', footKey=label+'Ankle';
      const stride=sign*value('stride');
      // Lower the T pose first to keep a natural wrist roll.
      turn(arm,Z,-sign*80);
      if (a[handKey]) solve(arm,fore,wrist,point(handKey),new V(sign*.55,-1,-.45));
      else {
        turn(arm,X,-stride-(sign<0?value('reach'):0));
        turn(fore,X,-12);
      }
      if (a[footKey]) {
        const orientation=foot.getWorldQuaternion(new Q());
        solve(thigh,calf,foot,point(footKey),new V(sign*.08,0,1));
        foot.quaternion.copy(calf.getWorldQuaternion(new Q()).invert().multiply(orientation));
      } else {
        turn(thigh,X,stride);
        turn(calf,X,Math.max(0,stride)*.7);
      }
      const grip=value(label+'Grip');
      if (grip) {
        const across=pos(joint('index_01')).sub(pos(joint('pinky_01'))).normalize();
        for (const finger of ['index','middle','ring','pinky'])
          for(const digit of [1,2,3]) turn(joint(finger+'_0'+digit),across,-sign*grip*[0,65,84,45][digit]);
        turn(joint('thumb_01'),across,-sign*grip*33);
      }
    }
    root.position.copy(point('position'));
    root.scale.setScalar(value('size',1));
    turn(root,Y,value('yaw'));
    scene.updateMatrixWorld(true);
    return targets;
  }
  return {sample,targets,bones};
}
