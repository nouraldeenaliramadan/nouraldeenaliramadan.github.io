import * as T from './node_modules/three/build/three.module.js';
export {T};
export const W=1080,H=1920;
export const C={bg0:'#3b332c',bg1:'#0f0d0b',ink:'#f6f1e8',mute:'#b8ac9c',blue:'#86c9bd',gold:'#e8c464',red:'#ef6a5b',green:'#7fd1a8'};
export const col=h=>new T.Color(h);
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
export const lerp=(a,b,k)=>a+(b-a)*k;
export const hash=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const VS=`
attribute float cav; varying vec3 vN,vP,vW,vO; varying float vC; varying vec2 vU;
uniform vec3 uBend; uniform vec2 uBendY; uniform float uInflate,uInfY;
void main(){ vU=uv; vC=cav; vec3 q=position+normal*uInflate*(uInfY>0.?1.-smoothstep(uInfY-250.,uInfY+80.,position.y):1.); vO=position;
 float h=clamp((position.y-uBendY.x)/(uBendY.y-uBendY.x),0.,1.); q+=uBend*sin(3.14159*h);
 vec4 w=vec4(q,1.); vec3 n=normal;
 #ifdef USE_INSTANCING
 w=instanceMatrix*w; n=mat3(instanceMatrix)*n; vO+=instanceMatrix[3].xyz;
 #endif
 #ifdef USE_INSTANCING_COLOR
 vC*=1.;
 #endif
 w=modelMatrix*w; vW=w.xyz; vec4 m=viewMatrix*w; vP=m.xyz; vN=normalize(mat3(viewMatrix)*mat3(modelMatrix)*n); gl_Position=projectionMatrix*m; }`;
const FS=`
precision highp float; varying vec3 vN,vP,vW,vO; varying float vC; varying vec2 vU;
uniform vec3 uCol,uDeep,uRim,uEmi,uPulseCol,uHiCol; uniform float uOp,uFres,uSpec,uGloss,uNoise,uNF,uEm,uPulse,uPK,uPT,uPW,uPY,uCav,uHiA,uFade,uGh,uNear; uniform vec3 uVeil; uniform float uVein,uVS,uPO,uDes,uShA,uShB; uniform sampler2D tSh; uniform mat4 uShM;
uniform vec4 uHi,uHi2; uniform vec2 uClipY; uniform vec4 uWv; uniform vec3 uWCol; uniform float uWA; uniform vec2 uFog;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float shd(){ if(uShA<.5)return 1.; vec3 q=(uShM*vec4(vW,1.)).xyz*.5+.5; if(q.x<.01||q.y<.01||q.x>.99||q.y>.99)return 1.; float s=0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float z=texture2D(tSh,q.xy+vec2(i,j)*uShB).r; s+=1.-smoothstep(.0035,.009,q.z-z);} return s/9.; }
void main(){
 vec3 n=normalize(vN); vec3 v=normalize(-vP); if(dot(n,v)<0.)n=-n;
 float nz=0.; if(uNoise>0.){nz=ns(vO*uNF)*.65+ns(vO*uNF*2.7)*.35-.5; vec3 dx=dFdx(vP),dy=dFdy(vP); float a=dFdx(nz),b=dFdy(nz); vec3 r1=cross(dy,n),r2=cross(n,dx); float d=dot(dx,r1); vec3 g=(a*r1+b*r2)*sign(d)/max(abs(d),1e-9); float L=length(g)/uNF; n=normalize(n-uNoise*.9*g/uNF/(1.+L*.6)); }
 float cv=clamp(vC*uCav,0.,1.);
 vec3 l=normalize(vec3(.55,.75,.6)), l2=normalize(vec3(-.8,.1,.35)), l3=normalize(vec3(-.35,.55,-.75));
 float d=dot(n,l); float w=clamp((d+.34)/1.34,0.,1.); w*=w; float sh=shd(); w*=mix(.16,1.,sh);
 vec3 base=mix(uCol,uDeep,clamp(cv+nz*uNoise*.9,0.,1.));
 if(uVein>0.){vec3 vp=vO*uNF*uVS+nz*1.3; float r1=abs(ns(vp)-.5)*2., r2=abs(ns(vp*2.3+7.)-.5)*2.; float ve=(1.-smoothstep(.0,.10,r1))*.8+(1.-smoothstep(0.,.09,r2))*.45; base=mix(base,uDeep*vec3(1.,.5,.5),clamp(ve*uVein,0.,.85));}
 if(uDes>0.){float gy=dot(base,vec3(.4,.4,.2)); base=mix(base,vec3(gy)*vec3(.95,.9,.86)+.05,uDes*smoothstep(1330.,1480.,vO.y));}
 vec3 c=base*(vec3(1.,.95,.88)*w*1.42 + vec3(.46,.41,.36)*clamp(dot(n,l2)*.5+.5,0.,1.)*.27 + .03);
 c+=uDeep*.35*clamp(1.-abs(d+.1)*2.2,0.,1.); c*=1.-.6*cv;
 vec3 hv=normalize(l+v); float sp=pow(max(dot(n,hv),0.),uGloss)*uSpec; hv=normalize(l2+v); sp+=pow(max(dot(n,hv),0.),uGloss*.5)*uSpec*.25;
 float f=pow(1.-clamp(dot(n,v),0.,1.),2.4);
 vec3 rf=reflect(-v,n); float sb=smoothstep(0.,.10,.20-abs(rf.x-.42))*smoothstep(0.,.10,.34-abs(rf.y-.52))*step(0.,rf.z+.2); sp=sp*mix(.35,1.,sh)+sb*uSpec*.42*mix(.3,1.,sh); c+=sp*(1.-.7*cv); c+=uRim*f*(.35+1.1*clamp(dot(n,l3)+.4,0.,1.));
 float s=mix(vU.x,abs(vO.y-uPO),uPY); float ph=fract(s*uPK-uPT); float pu=uPulse*exp(-pow((ph-.5)/uPW,2.));
 float hi=0.; if(uHiA>0.){ hi=max(1.-smoothstep(uHi.w*.55,uHi.w,distance(vO,uHi.xyz)+nz*uHi.w*.5), 1.-smoothstep(uHi2.w*.55,uHi2.w+1e-4,distance(vO,uHi2.xyz)+nz*uHi2.w*.5))*uHiA; c=mix(c,uHiCol*(.35+w*1.1)+sp,hi*.85); }
 float wv=0.; if(uWA>0.){float q=distance(vO,uWv.xyz)-uWv.w; wv=(exp(-q*q/60.)+.35*smoothstep(-34.,0.,q)*step(q,0.))*uWA; c+=uWCol*wv;}
 c+=uEmi*uEm*(.45+.75*f+.3*w)+uPulseCol*pu;
 float a=clamp(uOp*mix(1.,.12+1.9*f,uFres)+sp*uFres*.6+pu*.8+hi*.3*step(.001,uOp),0.,1.);
 if(uClipY.y>uClipY.x)a*=smoothstep(uClipY.x,uClipY.y,vW.y*0.+vO.y);
 c=mix(c,base*.55+uRim*.32,uGh*.55); if(uNear>0.)a*=smoothstep(uNear-40.,uNear+40.,-vP.z);
 if(uVeil.z>0.)a*=mix(.10,1.,smoothstep(uVeil.z*.45,uVeil.z,length((vO.xy-uVeil.xy)*vec2(1.,.8))));
 float fg=smoothstep(uFog.x,uFog.y,-vP.z); c=mix(c,vec3(.05,.042,.035),fg*.85);
 c=max(c,0.); c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); a*=uFade;
 if(a<.004)discard; gl_FragColor=vec4(c*a,a);
}`;
export const SH={tSh:{value:null},uShM:{value:new T.Matrix4()},uShA:{value:0},uShB:{value:1/1280}};
const c3=h=>new T.Color(h).convertSRGBToLinear?new T.Color(h):new T.Color(h);
export function mat(o={}){
 const u={uCol:c3(o.col||'#d08070'),uDeep:c3(o.deep||'#6a1f1c'),uRim:c3(o.rim||'#cbbfae'),uEmi:c3(o.emi||C.gold),uPulseCol:c3(o.pcol||'#ffd98a'),uHiCol:c3('#ff3a2a'),
 uOp:o.op??1,uFres:o.fres??0,uSpec:o.spec??.35,uGloss:o.gloss??50,uNoise:o.noise??0,uNF:o.nf??1,uEm:0,uPulse:0,uPK:o.pk??1,uPT:0,uPW:o.pw??.07,uPY:o.py??0,uCav:o.cav??0,uHiA:0,uFade:1,uInflate:0,uGh:0,uNear:0,uVeil:V(0,0,0),uVein:o.vein??0,uVS:o.vs??1,uPO:o.po??0,uDes:0,uInfY:0,
 uHi:new T.Vector4(0,0,0,.001),uHi2:new T.Vector4(0,0,0,.0001),uClipY:new T.Vector2(0,0),uWv:new T.Vector4(),uWCol:c3('#a98bff'),uWA:0,uFog:new T.Vector2(1e5,2e5),uBend:V(0,0,0),uBendY:new T.Vector2(0,1)};
 const U={};for(const k in u)U[k]={value:u[k]};for(const k in SH)U[k]=SH[k];
 const tr=!!(o.tr||(o.fres??0)>0);
 const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:U,transparent:true,depthWrite:!tr,side:o.side??(tr?T.DoubleSide:T.FrontSide),blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
 m.u=U;m.def={op:u.uOp,fres:u.uFres,col:o.col||'#d08070'};return m;}
const preM=new T.ShaderMaterial({vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false,transparent:true,uniforms:{uBend:{value:V(0,0,0)},uBendY:{value:new T.Vector2(0,1)},uInflate:{value:0},uInfY:{value:0}}});
export function mesh(g,m,{pre=false,order=0}={}){ if(!g.attributes.cav)g.setAttribute('cav',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1)); if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
 const k=new T.Mesh(g,m);k.renderOrder=order;k.frustumCulled=false;k.m=m.u;
 if(pre){const q=new T.Mesh(g,preM);q.renderOrder=order-.5;q.frustumCulled=false;k.add(q);k.pre=q}return k;}
export function inst(g,m,n,order=0){ if(!g.attributes.cav)g.setAttribute('cav',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1)); const k=new T.InstancedMesh(g,m,n);k.frustumCulled=false;k.renderOrder=order;k.m=m.u;return k;}
export function show(o,op,fade=1){o.visible=op*fade>.004;if(o.m){o.m.uOp.value=op;}}
export const SKZ=y=>lerp(66,136,clamp((y-690)/190));
export async function load(n,{org=[0,0,0],filt=null,cav=true,skin=false}={}){
 const b=await(await fetch('assets/mesh/'+n+'.bin')).arrayBuffer();const[nv,ni]=new Uint32Array(b,0,2);
 const p=new Float32Array(b.slice(8,8+nv*12));let ix=new Uint32Array(b.slice(8+nv*12));
 if(skin)for(let i=0;i<nv;i++){const x=Math.abs(p[i*3]),y=p[i*3+1];if(x<72&&y>640&&y<900){const k=clamp((72-x)/16)*clamp((y-640)/20)*clamp((900-y)/30);p[i*3+2]=lerp(p[i*3+2],Math.min(p[i*3+2],SKZ(y)),k)}}
 if(filt){const o=[];for(let i=0;i<ix.length;i+=3)if([0,1,2].every(k=>filt(p[ix[i+k]*3],p[ix[i+k]*3+1],p[ix[i+k]*3+2])))o.push(ix[i],ix[i+1],ix[i+2]);ix=new Uint32Array(o)}
 for(let i=0;i<nv;i++){p[i*3]-=org[0];p[i*3+1]-=org[1];p[i*3+2]-=org[2]}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
 if(cav){const N=g.attributes.normal.array;let c=new Float32Array(nv),k=new Float32Array(nv);const e=(a,b)=>{const x=p[b*3]-p[a*3],y=p[b*3+1]-p[a*3+1],z=p[b*3+2]-p[a*3+2],l=Math.hypot(x,y,z)+1e-6;c[a]+=(x*N[a*3]+y*N[a*3+1]+z*N[a*3+2])/l;k[a]++};
  for(let i=0;i<ix.length;i+=3){const[a,b,d]=[ix[i],ix[i+1],ix[i+2]];e(a,b);e(b,a);e(b,d);e(d,b);e(a,d);e(d,a)}
  for(let i=0;i<nv;i++)c[i]=k[i]?c[i]/k[i]:0;
  for(let r=0;r<3;r++){const s=new Float32Array(nv);k.fill(0);for(let i=0;i<ix.length;i+=3){const t=[ix[i],ix[i+1],ix[i+2]];for(const a of t)for(const b of t){s[a]+=c[b];k[a]++}}for(let i=0;i<nv;i++)c[i]=k[i]?s[i]/k[i]:0}
  for(let i=0;i<nv;i++)c[i]=clamp(c[i]*2.6+.12);g.setAttribute('cav',new T.BufferAttribute(c,1))}
 return g;}
// variable-radius tube; uv.x runs along the length
export function tube(pts,r,{seg=0,rad=16,closed=false,n=null}={}){
 const cu=pts.getPointAt?pts:new T.CatmullRomCurve3(pts,closed,'centripetal');seg=seg||Math.max(24,pts.length*8);
 const fr=cu.computeFrenetFrames(seg,closed);const P=[],N=[],U=[],I=[];const R=typeof r=='function'?r:()=>r;
 for(let i=0;i<=seg;i++){const u=i/seg,q=cu.getPointAt(u),a=fr.normals[i],b=fr.binormals[i],rr=R(u);
  for(let j=0;j<=rad;j++){const t=j/rad*6.28318,c=Math.cos(t),s=Math.sin(t);const nx=c*a.x+s*b.x,ny=c*a.y+s*b.y,nz=c*a.z+s*b.z;P.push(q.x+rr*nx,q.y+rr*ny,q.z+rr*nz);N.push(nx,ny,nz);U.push(u,j/rad)}}
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.curve=cu;return g;}
export function merge(gs){let P=[],N=[],U=[],I=[],o=0;for(const g of gs){const p=g.attributes.position;for(const[a,k]of[[P,'position'],[N,'normal'],[U,'uv']]){const s=g.attributes[k].array;for(let i=0;i<s.length;i++)a.push(s[i])}const ix=g.index.array;for(let i=0;i<ix.length;i++)I.push(ix[i]+o);o+=p.count}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}
