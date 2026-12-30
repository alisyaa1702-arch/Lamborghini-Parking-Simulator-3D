import * as T from 'three'

// Reproject the last reflection in world space so the road stays anchored
// even when the auxiliary camera renders less often than the driving view.
export function reflections(renderer,scene,roads,cube,rain,bay){
 const target=new T.WebGLRenderTarget(16,16)
 const mirror=new T.PerspectiveCamera(),dir=new T.Vector3()
 const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4()
 const matrix=new T.Matrix4(),strength={value:0}
 let age=1,face=-1
 for(const m of roads){
  m.bumpMap=m.map;m.bumpScale=.023
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{wetPlane:{value:target.texture},wetVP:{value:matrix},wetStrength:strength})
   shader.vertexShader='uniform mat4 wetVP; varying vec4 wetUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 roadPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     roadPoint=instanceMatrix*roadPoint;
    #endif
    wetUV=wetVP*modelMatrix*roadPoint;`)
   shader.fragmentShader='uniform sampler2D wetPlane; uniform float wetStrength; varying vec4 wetUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(wetStrength>0. && wetUV.w>0.){
     vec2 uv=wetUV.xy/wetUV.w*.5+.5;
     float grain=texture2D(map,vMapUv).g;
     float edge=smoothstep(0.,.055,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     uv.y+=(grain-.18)*.046;
     vec3 image=texture2D(wetPlane,uv).rgb;
     float grazing=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
     outgoingLight=mix(outgoingLight,image,wetStrength*edge*(.16+.47*grazing));
    }
    #include <opaque_fragment>`)
  }
 }
 function surface(camera,q){
  const w=Math.max(32,Math.round([0,0,384,640,960][q]*Math.min(1,camera.aspect))),h=Math.max(32,Math.round(w/camera.aspect))
  target.setSize(w,h)
  mirror.copy(camera,false);mirror.position.y*=-1
  camera.getWorldDirection(dir);dir.y*=-1
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1
  mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld()
  // Oblique near plane excludes the underside of streets and garage floors.
  plane.setComponents(0,1,0,-.035).applyMatrix4(mirror.matrixWorldInverse)
  clip.set(...plane.normal.toArray(),plane.constant)
  corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(mirror.projectionMatrixInverse)
  clip.multiplyScalar(2/clip.dot(corner))
  const p=mirror.projectionMatrix.elements
  p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  for(const m of roads)m.visible=false
  renderer.setRenderTarget(target);renderer.render(scene,mirror)
  for(const m of roads)m.visible=true
 }
 return {
 reset(){age=1;face=-1;strength.value=0;cube.renderTarget.texture.generateMipmaps=true},
 update(dt,camera,root,q,wet){
  age+=dt
  const planar=wet&&q>=2&&camera.position.y>.35
  if(!planar)strength.value=0
  const refresh=planar&&(age>=1/[1,1,12,22,36][q]||!strength.value)
  if(q>=3&&face<0&&cube.position.distanceTo(root.position)>(q===4?12:24)){
   face=0;cube.position.copy(root.position);cube.position.y+=1.5;cube.updateMatrixWorld()
  }
  if(!refresh&&(face<0||q<3))return
  const shadow=renderer.shadowMap.autoUpdate,visible=rain.visible,car=root.visible
  renderer.shadowMap.autoUpdate=false;rain.visible=bay.visible=false
  if(refresh){surface(camera,q);age=0;strength.value=[0,0,.63,.82,.94][q]}
  if(face>=0&&q>=3){
   // One cube face per frame. Keep using the previous filtered probe until complete.
   const rt=cube.renderTarget
   root.visible=false;rt.texture.generateMipmaps=face===5
   renderer.setRenderTarget(rt,face);renderer.render(scene,cube.children[face])
   if(++face===6){face=-1;rt.texture.needsPMREMUpdate=true}
  }
  renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=shadow
  root.visible=car;rain.visible=visible;bay.visible=true
 }}
}
