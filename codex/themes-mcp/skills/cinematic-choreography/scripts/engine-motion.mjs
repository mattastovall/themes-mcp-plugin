// No second copy of Three.js. Pass actual Object3Ds (including bones or sockets).
export function motionRecorder({shot, width, height, fps, targets}) {
  const entries = Object.entries(targets);
  if (!shot?.trim() || !entries.length || ![width,height,fps].every(x=>Number.isInteger(x)&&x>0)
      || fps>240 || entries.some(([key,obj])=>!key.trim()||!obj?.isObject3D)) throw Error('Invalid motion capture');
  const frames = [];
  const flat = m => m.clone().transpose().toArray();
  return {
    sample(frame,camera) {
      if (frame!==frames.length || !camera?.isCamera || camera.reversedDepth || camera.coordinateSystem!==2000)
        throw Error('Use consecutive zero-based frames and a standard WebGL camera');
      camera.updateWorldMatrix(true,false);
      const world = Object.fromEntries(entries.map(([name,obj])=>{
        obj.updateWorldMatrix(true,false);
        return [name,flat(obj.matrixWorld)];
      }));
      frames.push({frame,view:flat(camera.matrixWorldInverse),projection:flat(camera.projectionMatrix),world});
    },
    json(count) {
      if (!count || frames.length!==count) throw Error('Incomplete frame capture');
      return JSON.stringify({format:'engine-motion/v1',engine:'three',shot,width,height,fps,frames},
        (_,value)=>{if(typeof value==='number'&&!Number.isFinite(value))throw Error('Nonfinite matrix');return value});
    }
  };
}
