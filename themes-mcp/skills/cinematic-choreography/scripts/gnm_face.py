# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["numpy>=1.26,<3"]
# ///
"""Bake a Google GNM v3 OpenXR face into a Three.js animated body."""
from pathlib import Path
import hashlib
import json
import os
import struct
import sys
import tempfile
import urllib.request
import numpy as np

MODEL='fdf022ef1563306ac274e455a76b3b5e7b7b009cefe4f85909271c850275055a'
URL='https://huggingface.co/google/gnm-v3/resolve/afc26f4d4708f14e66ab9dcb22f6a2ad9678ff3a/v3_0/gnm_openxr_head.npz'


def cached(url,sha,suffix):
    root=Path(os.environ.get('GNM_CACHE',Path.home()/'.cache/adcut/gnm'))
    root.mkdir(parents=True,exist_ok=True)
    path=root/(sha+suffix)
    if not path.exists():
        with urllib.request.urlopen(url,timeout=120) as stream:
            data=stream.read(64000000)
        if hashlib.sha256(data).hexdigest()!=sha:
            raise ValueError('Unexpected model download')
        with tempfile.NamedTemporaryFile(dir=root,delete=False) as temp:
            temp.write(data)
        Path(temp.name).replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=sha:
        raise ValueError('Changed model cache '+str(path))
    return path


def model():
    return np.load(cached(URL,MODEL,'.npz'),allow_pickle=False)


def neutral(d,identity):
    coeff=np.asarray(identity,dtype=float)
    if coeff.shape!=(126,) or not np.all(np.abs(coeff)<=3):
        raise ValueError('Expected 126 bounded GNM OpenXR identity parameters')
    # Bind pose, with neck and head rotation supplied by the actor skeleton.
    return d['template_vertex_positions']+np.einsum('i,ijk->jk',coeff,d['vertex_identity_basis'])


def unpack(data):
    end=20+struct.unpack_from('<I',data,12)[0]
    return json.loads(data[20:end]),bytearray(data[end+8:])


def performance_weights(actor,count,morphs):
    """Frame-aligned expression and speech weights for baking and verification."""
    def curve(track,key,default=0):
        return np.interp(np.arange(count),[k['frame'] for k in track],[k.get(key,default) for k in track])
    poses=actor['poses']
    cues=actor.get('performance') or [dict(frame=0)]
    smile=curve(poses,'smile')
    gaze=curve(poses,'gaze',.5)*2-1
    motion={key:curve(cues,key) for key in morphs}
    for key,value in dict(blink=curve(poses,'blink'),smile=smile,frown=-smile,age=curve(poses,'age'),
                          lookLeft=gaze,lookRight=-gaze).items():
        motion[key]=np.maximum(motion[key],value)
    if actor.get('voice'):
        keys=actor['voice']['keys']
        if len(keys)!=count or any(k['frame']!=i for i,k in enumerate(keys)):
            raise ValueError('Expected one speech sample per frame')
        for name in ('press','jaw','pucker'):
            motion[name]=curve(keys,name)
    motion['tired']*=1-motion['blink']
    values=np.stack(list(motion.values()),axis=1)
    if not np.all((values>=0)&(values<=1)):raise ValueError('Invalid expression weights')
    return values


def bake(data,actor,count,fps):
    doc,buf=unpack(data)
    def put(array,kind,code=5126):
        array=np.asarray(array,dtype={5126:'<f4',5123:'<u2'}[code])
        view=dict(buffer=0,byteOffset=len(buf),byteLength=array.nbytes)
        buf.extend(array.tobytes())
        buf.extend(bytes(-len(buf)%4))
        entry=dict(bufferView=len(doc['bufferViews']),componentType=code,count=len(array),type=kind)
        if kind=='VEC3':
            entry.update(min=array.min(0).tolist(),max=array.max(0).tolist())
        doc['bufferViews'].append(view)
        doc['accessors'].append(entry)
        return len(doc['accessors'])-1
    def get(idx,dtype):
        a=doc['accessors'][idx]
        v=doc['bufferViews'][a['bufferView']]
        return np.frombuffer(buf,dtype,offset=v.get('byteOffset',0),count=v['byteLength']//np.dtype(dtype).itemsize).copy()
    materials={m['name']:i for i,m in enumerate(doc['materials'])}
    skin=doc['materials'][materials['Skin']]['pbrMetallicRoughness']['baseColorFactor'][:3]
    first=actor['rig']=='adult-a'
    eye_y=1.699 if first else 1.656
    cut=eye_y-.119
    nodes=doc['nodes']
    for n in nodes:
        if n['name'] in ('Eyebrows','Eyes'):
            n.pop('mesh',None)
            n.pop('skin',None)
        if 'skin' not in n:continue
        for primitive in doc['meshes'][n['mesh']]['primitives']:
            if primitive['material']!=materials['Skin']:continue
            pos=get(primitive['attributes']['POSITION'],'<f4').reshape(-1,3)
            triangles=get(primitive['indices'],'<u2').reshape(-1,3)
            # Carry the existing neck up inside the head, collapsing the
            # original jaw behind the GNM surface rather than leaving a hole.
            keep=pos[triangles,1].mean(1)<cut+.047
            bridge=np.clip((pos[:,1]-cut+.012)/.058,0,1)
            bridge=bridge*bridge*(3-2*bridge)
            pos[:,2]=np.minimum(pos[:,2],.024)
            pos[:,0]*=1-.64*bridge
            pos[:,2]=pos[:,2]*(1-bridge)-.032*bridge
            primitive['attributes']['POSITION']=put(pos,'VEC3')
            primitive['indices']=put(triangles[keep].flatten(),'SCALAR',5123)
    face=actor['face']
    if face['model']!='gnm-openxr-v3':raise ValueError('Unknown face model')
    d=model()
    base=neutral(d,face['identity'])
    masks={k:v>.5 for k,v in zip(d['vertex_group_names'],d['vertex_groups'])}
    expr=dict(zip(d['expression_names'],d['expression_basis']))
    def pair(name):
        return expr[name+'_l']+expr[name+'_r']
    morphs={
        'blink':pair('eyes_closed'),
        'smile':pair('lip_corner_puller')+pair('cheek_raiser')*.55,
        'frown':pair('lip_corner_depressor')+pair('brow_lowerer')*.48,
        'surprise':pair('upper_lid_raiser')+pair('inner_brow_raiser')+pair('outer_brow_raiser'),
        'jaw':expr['jaw_drop'],
        'pucker':pair('lip_pucker'),
        'press':pair('lip_pressor'),
        'tired':pair('eyes_closed')*.44+pair('inner_brow_raiser')*.3+pair('lip_corner_depressor')*.4,
    }
    for name,sign in [('lookLeft',1),('lookRight',-1)]:
        delta=pair('eyes_look_'+('left' if sign==1 else 'right')).copy()
        for eye in ['left_eye','right_eye']:
            sel=masks[eye]
            center=base[sel].mean(0)
            x,y,z=(base[sel]-center).T
            angle=.22*sign
            c,s=np.cos(angle),np.sin(angle)
            delta[sel]=np.stack([(c-1)*x+s*z,y*0,(c-1)*z-s*x],1)
        morphs[name]=delta
    # Stylized aging is a supplemental art control, not a demographic estimate.
    age=pair('brow_lowerer')*.16+pair('lid_tightener')*.24
    age[masks['chin_region']|masks['left_cheek_region']|masks['right_cheek_region'],1]-=.003
    morphs['age']=age
    color=np.tile(skin,(len(base),1))
    for group,c in [('mouth_sock',[.05,.009,.01]),('gums',[.32,.05,.055]),('teeth',[.94,.87,.75]),
                    ('tongue',[.45,.06,.07]),('eyes',[.94,.9,.86]),('irises',[.075,.039,.018]),('pupils',[.003]*3)]:
        color[masks[group]]=c
    # Delineate the iris on the exposed sclera even in small previews.
    x,y,z=base.T
    iris=np.hypot(np.abs(x)-.0308,y-.303)
    color[masks['eye_interiors']&(iris<.007)]=[.055,.026,.012]
    color[masks['eye_interiors']&(iris<.004)]=[.002,.001,.001]
    color[masks['upper_lip']|masks['lower_lip']]=np.multiply(skin,[.9,.45,.6])
    x,y,z=d['template_vertex_positions'].T
    dist=np.abs(y-(.319-.005*((np.abs(x)-.034)/.024)**2))
    opacity=np.clip((.004-dist)/.002,0,1)*np.clip((.024-np.abs(np.abs(x)-.034))/.004,0,1)*(z>.075)
    color+=opacity[:,None]*([.034,.016,.009]-color)
    scale=.94 if first else .91
    verts=(base-[0,.303,.104])*scale+[0,eye_y,.064 if first else .059]
    # Tuck the GNM collar inside the existing skinned neck. The original
    # shoulder fan would otherwise poke through the shirt during a nod.
    tuck=np.clip((.206-base[:,1])/.087,0,1)
    tuck=tuck*tuck*(3-2*tuck)
    center=np.array([0,0,-.031])
    verts[:,[0,2]]+=(center[[0,2]]-verts[:,[0,2]])*(tuck*.9)[:,None]
    triangles=d['triangles']
    keep=~masks['eye_exteriors'][triangles].any(1)&(verts[triangles,1].min(1)>cut-.047)
    ids,indices=np.unique(triangles[keep].reshape(-1),return_inverse=True)
    pts=verts[ids]
    tri=indices.reshape(-1,3)
    normal=np.zeros_like(pts)
    u,v,w=pts[tri].transpose(1,0,2)
    normals=np.cross(v-u,w-u)
    for k in range(3):np.add.at(normal,tri[:,k],normals)
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-10)
    bones=[nodes[i]['name'] for i in doc['skins'][0]['joints']]
    joints=np.zeros((len(ids),4),dtype=int)
    joints[:,0]=bones.index('Head')
    joints[:,1]=bones.index('neck_01')
    weights=np.zeros_like(joints,dtype=float)
    weights[:,0]=np.clip((pts[:,1]-cut+.036)/.046,0,1)
    weights[:,1]=1-weights[:,0]
    attr=dict(POSITION=put(pts,'VEC3'),NORMAL=put(normal,'VEC3'),COLOR_0=put(color[ids],'VEC3'),
              JOINTS_0=put(joints,'VEC4',5123),WEIGHTS_0=put(weights,'VEC4'))
    mat=len(doc['materials'])
    doc['materials'].append(dict(name='GNM',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.76)))
    target=[dict(POSITION=put(delta[ids]*scale,'VEC3')) for delta in morphs.values()]
    prim=dict(attributes=attr,indices=put(indices.ravel(),'SCALAR',5123),material=mat,targets=target)
    node=len(nodes)
    nodes.append(dict(name='GNMFace',skin=0,mesh=len(doc['meshes']),extras=dict(character=face)))
    nodes[doc['scenes'][0]['nodes'][0]]['children'].append(node)
    doc['meshes'].append(dict(name='GNMFace',primitives=[prim],weights=[0]*len(target),extras=dict(targetNames=list(morphs))))
    values=performance_weights(actor,count,morphs)
    anim=doc['animations'][0]
    anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=node,path='weights')))
    anim['samplers'].append(dict(input=anim['samplers'][0]['input'],output=put(values.flatten(),'SCALAR'),interpolation='LINEAR'))
    doc['buffers'][0]['byteLength']=len(buf)
    meta=json.dumps(doc,separators=(',',':'),allow_nan=False).encode()
    meta+=b' '*(-len(meta)%4)
    return struct.pack('<5I',0x46546c67,2,28+len(meta)+len(buf),len(meta),0x4e4f534a)+meta+struct.pack('<2I',len(buf),0x004e4942)+buf


if __name__=='__main__':
    film,shot,slot,path=sys.argv[1:]
    f=json.loads(Path(film).read_text())
    s=f['shots'][int(shot)]
    result=bake(Path(path).read_bytes(),s['actors'][int(slot)],s['frames'],f['fps'])
    Path(path).write_bytes(result)
