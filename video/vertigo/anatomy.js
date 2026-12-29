import {T,V,C,mat,mesh,inst,tube,merge,load,hash,lerp,clamp,ss} from './core.js';
// ---------- LEFT membranous labyrinth. +x lateral, +y up, +z anterior. 1 unit ~ 1 mm ----------
const arc=(c,a,b,r,t0,t1,n)=>Array.from({length:n},(_,i)=>{const t=lerp(t0,t1,i/(n-1));return c.clone().addScaledVector(a,r*Math.cos(t)).addScaledVector(b,r*Math.sin(t))});
const s2=Math.SQRT1_2,UP=V(0,1,0);
export const LAB=(()=>{
 const crusTop=V(-1.3,3.0,-1.9),crusBot=V(-.9,1.2,-1.2);
 // anterior canal: vertical plane, crus (posteromedial) -> ampulla (anterolateral)
 const dA=V(s2,0,s2),cA=V(.35,3.6,-.3);const A=[...arc(cA,dA,UP,2.75,3.45,-.62,16)];A.unshift(crusTop);A.push(V(1.7,1.0,1.25));
 // posterior canal: vertical plane at right angles, crus -> loops posterolaterally -> ampulla inferiorly
 const dP=V(s2,0,-s2),cP=V(.1,.9,-3.3);const P=[...arc(cP,dP,UP,2.75,2.25,-1.95,16)];P.unshift(crusTop);P.push(V(-.75,-.9,-1.9));
 // lateral canal: ampulla anterior (next to the anterior ampulla) -> loops laterally -> posterior utricle; plane 30deg up anteriorly
 const zz=V(0,.5,.866),cL=V(2.0,.75,-.55);const L=[...arc(cL,V(1,0,0),zz,2.35,2.2,-2.2,16)];L.unshift(V(.55,1.35,.95));L.push(V(-.2,.35,-1.7));
 return{ant:new T.CatmullRomCurve3(A,false,'centripetal'),post:new T.CatmullRomCurve3(P,false,'centripetal'),lat:new T.CatmullRomCurve3(L,false,'centripetal'),
 ampA:V(1.55,1.75,1.15),ampL:V(.95,1.62,1.05),ampP:V(-.95,-1.45,-2.2),utr:V(0,.55,-.3),sac:V(-.55,-1.0,1.35),coch:V(-1.2,-2.2,4.4),gang:V(-5.6,-.3,.6),crusTop,crusBot}})();
const D=.42,TC=new T.Color();
function ell(c,r,rot){const g=new T.SphereGeometry(1,40,28);g.scale(...r);if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(rot));g.translate(c.x,c.y,c.z);return g}
export function labyrinth(){
 const g=new T.Group(),mm=(o={})=>mat({col:'#d98d80',deep:'#8c2f2b',rim:'#f3c4b0',fres:.68,op:.66,spec:1.0,gloss:110,vein:.5,vs:1.5,nf:1,emi:C.gold,...o});
 const cap=u=>Math.sqrt(clamp(Math.min(u,1-u)*60+.02));const amp=(u,at)=>(D+.42*Math.exp(-(((u-at)/.045)**2)))*cap(u);
 const add=(k,geo,o)=>{g[k]=mesh(geo,mm(o),{order:3});g.add(g[k]);return g[k]};
 add('ant',tube(LAB.ant,u=>amp(u,.93),{seg:120,rad:22}));add('post',tube(LAB.post,u=>amp(u,.93),{seg:120,rad:22}));add('lat',tube(LAB.lat,u=>amp(u,.09),{seg:120,rad:22}));
 add('crus',tube([LAB.crusTop,V(-1.15,2.1,-1.6),LAB.crusBot,V(-.5,.7,-.8)],.47,{seg:30,rad:20}));
 add('utr',ell(LAB.utr,[1.25,1.0,2.0],new T.Euler(-.35,0,0)));add('sac',ell(LAB.sac,[.95,1.0,1.05]));
 add('ductR',tube([LAB.sac,V(-.6,-1.9,2.2),V(-.3,-2.9,3.2)],.24,{seg:20,rad:12}));
 // cochlea: 2.5 turns, apex anterolateral
 const ax=V(.62,-.18,.76).normalize(),e1=V(0,1,0).addScaledVector(ax,-ax.y).normalize(),e2=ax.clone().cross(e1);
 const pts=[];for(let i=0;i<=90;i++){const u=i/90,a=u*2.6*6.283+2.6,r=lerp(2.45,.3,Math.pow(u,.85));pts.push(LAB.coch.clone().addScaledVector(ax,u*2.9-1).addScaledVector(e1,r*Math.cos(a)).addScaledVector(e2,r*Math.sin(a)))}
 add('coch',tube(pts,u=>lerp(.66,.24,Math.pow(u,.8))*Math.min(1,u*14+.15,(1-u)*18+.05),{seg:300,rad:20}),{op:.8,fres:.35});
 add('mod',tube([LAB.coch.clone().addScaledVector(ax,-1.6),LAB.coch.clone().addScaledVector(ax,2)],u=>lerp(.75,.08,u),{seg:16,rad:20}),{fres:0,tr:true,op:.9,col:'#e8c9a0'});
 // endolymph core
 g.endo=mesh(merge([tube(LAB.ant,D*.62,{seg:90,rad:12}),tube(LAB.post,D*.62,{seg:90,rad:12}),tube(LAB.lat,D*.62,{seg:90,rad:12}),ell(LAB.utr,[.95,.75,1.6],new T.Euler(-.35,0,0)),ell(LAB.sac,[.7,.72,.78])]),mat({col:'#9adccf',deep:'#2f8577',rim:'#d6fbf2',fres:.5,op:.0,spec:.4}),{order:2});g.add(g.endo);
 // nerve fascicles
 const fib=(from,n,sp,seed,to=LAB.gang)=>Array.from({length:n},(_,i)=>{const j=k=>(hash(seed+i*3.1+k)-.5);const a=from.clone().add(V(j(1)*sp,j(2)*sp,j(3)*sp));const m=a.clone().lerp(to,.5).add(V(j(4)*.5,-.25+j(5)*.5,j(6)*.5));return tube([a,m,to.clone().add(V(0,j(7)*.8,j(8)*.8)),to.clone().add(V(-3,.1+j(7)*.9,.1+j(8)*.9)),to.clone().add(V(-7,.3+j(7)*.8,j(8)*.8))],.055,{seg:36,rad:6})});
 const nm=()=>mat({col:'#f1d9a4',deep:'#9a6a2c',rim:'#ffeccb',spec:.3,pk:1.6,pw:.09,tr:true,op:1,side:T.FrontSide});
 g.nV=mesh(merge([...fib(LAB.ampA,6,.5,1),...fib(LAB.ampL,6,.5,40),...fib(LAB.ampP,7,.5,80),...fib(V(-.7,.2,0),12,1.4,120),...fib(LAB.sac,8,1,200)]),nm(),{order:1});
 g.nC=mesh(merge(fib(LAB.coch.clone().addScaledVector(ax,-1.2),18,1.3,300,V(-5.8,-1.6,1.2))),nm(),{order:1});g.nC.m.uCol.value.set('#dcb98a');
 g.gang=mesh(ell(LAB.gang,[.95,.6,.6]),nm(),{order:1});g.add(g.nV,g.nC,g.gang);
 g.parts=['ant','post','lat','crus','utr','sac','ductR','coch','mod'];
 g.look=(o={})=>{const a=o.op??1;for(const k of g.parts){const e=o[k]??0;const M=g[k].m;M.uEm.value=(o.glow??0)+Math.max(0,e);M.uOp.value=(k=='mod'?.9:k=='coch'?.8:.62)*a*(e<0?1+e:1);M.uEmi.value.set(o.emi||C.gold);g[k].visible=M.uOp.value>.01;M.uInflate.value=0}
  g.endo.m.uOp.value=(o.endo??0)*a;g.endo.visible=(o.endo??0)>.01;
  for(const k of['nV','nC','gang']){const M=g[k].m;M.uOp.value=(o.nerve??1)*a;g[k].visible=M.uOp.value>.01;M.uEm.value=(k=='nC'?o.nCe:o.nVe)??0;M.uEmi.value.set(o.nemi||o.emi||C.gold);M.uCol.value.set(k=='nC'?'#dcb98a':'#f1d9a4').lerp(TC.set(o.nemi||C.gold),clamp((k=='nC'?o.nCe:o.nVe)??0)*.8);M.uPulse.value=k=='nC'?0:(o.pulse??0);M.uPT.value=o.pt??0}};
 g.look();return g;}
// otoconia: calcite barrel with rhombohedral ends
export function crystal(){const p=[[0,-1],[.42,-.62],[.5,-.3],[.5,.3],[.42,.62],[0,1]].map(a=>new T.Vector2(...a));let g=new T.LatheGeometry(p,6);g=g.toNonIndexed();g.computeVertexNormals();return g}
export const crystalMat=o=>mat({col:'#e6d6b8',deep:'#86704c',rim:'#efe3cf',spec:.55,gloss:34,noise:.35,nf:2.4,...o});
// ---------- head ----------
export const ORG=[0,1515,75],LABP=V(36,-8,-2);
export const EYE=[V(-29.5,3,76),V(29.5,3,76)];
function irisTex(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#f1ece6';x.fillRect(0,0,512,512);
 for(let i=0;i<70;i++){const a=hash(i)*6.283,r0=250-hash(i+9)*30;x.strokeStyle=`rgba(190,60,50,${.10+hash(i+5)*.22})`;x.lineWidth=.8+hash(i+3)*1.6;x.beginPath();let r=r0,b=a;x.moveTo(256+r*Math.cos(b),256+r*Math.sin(b));for(let k=0;k<6;k++){r-=10+hash(i*7+k)*8;b+=(hash(i*5+k)-.5)*.16;x.lineTo(256+r*Math.cos(b),256+r*Math.sin(b))}x.stroke()}
 const g=x.createRadialGradient(256,256,30,256,256,122);g.addColorStop(0,'#c98a3c');g.addColorStop(.45,'#7d4a20');g.addColorStop(.85,'#4d2b14');g.addColorStop(1,'#1d0f08');x.fillStyle=g;x.beginPath();x.arc(256,256,122,0,7);x.fill();
 for(let i=0;i<260;i++){const a=i/260*6.283,h=hash(i+50);x.strokeStyle=h>.5?`rgba(240,190,110,${.1+h*.35})`:`rgba(30,14,6,${.15+h*.5})`;x.lineWidth=1+h*1.8;x.beginPath();x.moveTo(256+50*Math.cos(a),256+50*Math.sin(a));x.lineTo(256+(88+h*28)*Math.cos(a+.03*(h-.5)),256+(88+h*28)*Math.sin(a+.03*(h-.5)));x.stroke()}
 // landmark crypts make torsion legible
 for(const a of[-1.57,.5,2.4]){x.fillStyle='rgba(250,205,130,.75)';x.beginPath();x.ellipse(256+88*Math.cos(a),256+88*Math.sin(a),17,6,a,0,7);x.fill()}
 x.fillStyle='#050404';x.beginPath();x.arc(256,256,48,0,7);x.fill();const t=new T.CanvasTexture(c);t.anisotropy=4;t.colorSpace='';return t}
let IT;
export function eyeball(R=12.6){IT=IT||irisTex();const u={map:{value:IT},uFade:{value:1}};
 const m=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 o,n,p;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
 fragmentShader:`uniform sampler2D map;uniform float uFade;varying vec3 o,n,p;void main(){vec3 N=normalize(n),v=normalize(-p),d=normalize(o);vec2 q=d.xy*.5*.99+.5;vec3 c=d.z>0.?texture2D(map,q).rgb:vec3(.88,.8,.76);c=pow(c,vec3(2.2));
 vec3 l=normalize(vec3(.45,.8,.6));float w=clamp((dot(N,l)+.4)/1.4,0.,1.);float ed=pow(1.-clamp(dot(N,v),0.,1.),2.);c*=mix(vec3(.24,.21,.18),vec3(1.25,1.2,1.12),w*w);c=mix(c,c*vec3(1.,.72,.66),ed*.7);
 float s=pow(max(dot(N,normalize(l+v)),0.),260.)*1.8+pow(max(dot(N,normalize(vec3(-.5,.5,.8)+v)),0.),120.)*.25;c+=s;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c*uFade,uFade);}`,transparent:true});
 const k=new T.Mesh(new T.SphereGeometry(R,64,48),m);k.frustumCulled=false;k.isEye=1;const g=new T.Group();g.add(k);g.fade=u.uFade;
 g.gaze=(yaw,pitch=0,tor=0)=>{g.rotation.set(-pitch,yaw,tor,'YXZ')};return g}
export async function head(){
 const g=new T.Group();const L=(n,o={})=>load(n,{org:ORG,...o});
 const[skull,mand,ctx,cbl,pons,med,mid,skin,car,ver,bas,pica,aica,sca,rec,teeth]=await Promise.all([L('skull',{filt:(x,y)=>y>1448}),L('mandible'),L('cortex',{filt:(x,y)=>y>1450}),L('cerebellum'),L('pons',{filt:(x,y)=>y>1450}),L('medulla'),L('midbrain'),L('skin',{filt:(x,y)=>y>1330,cav:false}),L('carotid',{cav:false,filt:(x,y)=>y>1380}),L('vert',{cav:false}),L('basilar',{cav:false}),L('pica',{cav:false}),L('aica',{cav:false}),L('sca',{cav:false}),L('recti'),L('teeth')]);
 const A=(k,ge,mo,o)=>{g[k]=mesh(ge,mat(mo),o);g[k].base=mo;g.add(g[k])};
 const bone={col:'#cdbda2',deep:'#4a3324',rim:'#cdbca4',spec:.2,gloss:26,noise:.26,nf:1.0,cav:1.25,tr:true,side:T.FrontSide};
 A('skull',skull,bone,{pre:true,order:10});A('mand',mand,bone,{pre:true,order:10});A('teeth',teeth,{...bone,col:'#f3ecdc',deep:'#9a8566',noise:0,spec:.6,gloss:70,cav:.5},{pre:true,order:10});
 const br={col:'#cf8c7e',deep:'#5c1c1b',rim:'#d9b8a4',spec:.62,gloss:46,noise:.16,nf:.35,cav:1.3,vein:.55,vs:.42,tr:true,side:T.FrontSide};
 A('ctx',ctx,br,{pre:true,order:5});A('cbl',cbl,{...br,col:'#c07f69',cav:1.5,vs:.5},{pre:true,order:4});
 for(const[k,q]of[['pons',pons],['med',med],['mid',mid]])A(k,q,{...br,col:'#dcb48f',deep:'#7a3b28',noise:.14,vein:.4,vs:.55},{pre:true,order:3});
 A('skin',skin,{col:'#c9b9a4',deep:'#6b5a48',rim:'#f1e4d0',fres:1,op:.3,spec:.1,gloss:18,side:T.FrontSide},{pre:true,order:20});g.skin.m.uClipY.value.set(-125,-70);
 const art={col:'#b3261f',deep:'#4a0b09',rim:'#e88a72',spec:.8,gloss:70,noise:.12,nf:.5,tr:true,side:T.FrontSide,py:1,pk:.03,pw:.16,pcol:'#ff9a7a',emi:C.red};
 for(const[k,q]of[['car',car],['ver',ver],['bas',bas],['pica',pica],['aica',aica],['sca',sca]])A(k,q,art,{pre:true,order:6});
 A('rec',rec,{col:'#a83e35',deep:'#460f0d',rim:'#e0a08a',spec:.55,noise:.4,nf:.9,cav:.8,tr:true,side:T.FrontSide,emi:C.gold},{pre:true,order:7});
 g.eyes=EYE.map(p=>{const e=eyeball();e.position.copy(p);g.add(e);return e});
 g.labs=[-1,1].map(s=>{const l=labyrinth();const h=new T.Group();h.add(l);h.position.set(LABP.x*s,LABP.y,LABP.z);h.scale.set(1.9*s,1.9,1.9);g.add(h);l.holder=h;l.traverse(o=>{if(o.renderOrder!==undefined&&o.isMesh)o.renderOrder+=2;if(s<0&&o.isMesh)o.material.side=o.material.side===T.FrontSide?T.BackSide:T.DoubleSide});return l});
 g.keys=['skull','mand','ctx','cbl','pons','med','mid','skin','car','ver','bas','pica','aica','sca','rec','teeth'];
 g.look=(o={})=>{for(const k of g.keys){const M=g[k].m,v=o[k]??(k=='teeth'?o.mand:0)??0,a=Array.isArray(v)?v[0]:v,e=Array.isArray(v)?v[1]:0,c=Array.isArray(v)?v[2]:null;g[k].visible=a>.005;M.uOp.value=a;M.uEm.value=e||0;M.uEmi.value.set(c||C.gold);M.uHiA.value=0;M.uPulse.value=0;M.uWA.value=0;M.uFres.value=k=='skin'?1:(o.xr?.[k]??0);M.uGh.value=k=='skin'?0:(o.xr?.[k]??0);M.uCol.value.set(g[k].base.col)}
  g.eyes.forEach(e=>{e.visible=(o.eyes??0)>.01;e.fade.value=o.eyes??0;e.gaze(0,0,0)});g.labs.forEach((l,i)=>{const q=o.lab?.[i]??o.lab??0;l.holder.visible=q!==0;if(q)l.look(typeof q=='number'?{op:q}:q);l.traverse(m=>{if(m.isMesh)m.material.depthTest=!o.labTop})});g.rotation.set(0,0,0);g.position.set(0,0,0)};
 g.look();return g;}
// ---------- hero view of the three canals, in the canal frame (lateral canal horizontal, the two vertical canals at right angles) ----------
export const HN={lat:V(0,1,0),ant:V(s2,0,-s2),post:V(s2,0,s2)};
export function hero(){const g=new T.Group();g.k={};
 const latC=new T.CatmullRomCurve3([V(.55,1.25,.95),...arc(V(2.0,.95,-.45),V(1,0,0),V(0,0,1),2.45,2.2,-2.2,18),V(-.2,.55,-1.6)],false,'centripetal');
 const DEF={lat:[latC,.09,V(2.0,.95,-.45),'#e58a6c','#7a2a1c','#ffc3a8'],ant:[LAB.ant,.93,V(.35,3.45,-.3),'#d79a35','#6e420c','#ffd48a'],post:[LAB.post,.93,V(.1,.9,-3.3),'#74c4b6','#1f6458','#c9f7ec']};
 const cap=u=>Math.sqrt(clamp(Math.min(u,1-u)*60+.02));
 for(const k in DEF){const[cu,at,ctr,col,deep,rim]=DEF[k],n=HN[k];const amp=(u,w)=>Math.exp(-(((u-at)/w)**2));const q={};
  // bony canal (ghost), membranous duct (wet glass), endolymph core
  q.bone=mesh(tube(cu,u=>(.70+.40*amp(u,.055))*cap(u),{seg:180,rad:30}),mat({col:'#d9c7a8',deep:'#6b5a40',rim:'#f4e4c6',fres:1,op:.10,spec:.25,gloss:40}),{order:5});
  q.duct=mesh(tube(cu,u=>(.46+.44*amp(u,.05))*cap(u),{seg:260,rad:40}),mat({col,deep,rim,fres:.62,op:.62,spec:1.15,gloss:130,vein:.55,vs:1.9,nf:1,emi:col}),{order:4});
  q.core=mesh(tube(cu,u=>(.27+.20*amp(u,.05))*cap(u),{seg:260,rad:28}),mat({col,deep,rim,spec:.8,gloss:80,emi:col,pcol:rim,pk:7,pw:.12,side:T.FrontSide}),{order:1});
  // crista ampullaris + cupula across the ampulla
  const p=cu.getPointAt(at),tg=cu.getTangentAt(at),out=p.clone().sub(ctr);out.addScaledVector(tg,-out.dot(tg)).normalize();const B=new T.Matrix4().makeBasis(tg.clone(),out.clone(),tg.clone().cross(out));
  const pl=(r,off)=>{const e=new T.SphereGeometry(1,36,26);e.scale(...r);e.applyMatrix4(B);e.translate(p.x+out.x*off,p.y+out.y*off,p.z+out.z*off);return e};
  q.crista=mesh(pl([.20,.24,.52],.60),mat({col:'#c8413a',deep:'#5a1210',rim:'#ffb39c',spec:.6,gloss:50,noise:.3,nf:5}),{order:1});
  q.cup=mesh(pl([.10,.62,.62],.06),mat({col:'#f7e2b4',deep:'#a07b3c',rim:'#fff4d6',fres:.45,op:.6,spec:.7,gloss:70}),{order:2});
  const st=p.clone().addScaledVector(out,.8);q.nerve=mesh(merge(Array.from({length:7},(_,i)=>{const j=m=>hash(i*3.7+m+at*50)-.5;const a=st.clone().add(V(j(1)*.35,j(2)*.35,j(3)*.35));return tube([a,a.clone().addScaledVector(out,.7).add(V(-.9,-.3,0)),V(-2.9+j(4)*.6,-.4+j(5)*.8,.4+j(6)*.8),V(-4.6,-.2+j(5)*.5,.6+j(6)*.5)],.05,{seg:44,rad:7})})),mat({col:'#f1d9a4',deep:'#9a6a2c',rim:'#ffeccb',spec:.3,pk:1.4,pw:.09,side:T.FrontSide}),{order:1});
  // the plane the canal lies in: pane + engraved grid
  const e1=k=='lat'?V(1,0,0):V(0,1,0),e2=n.clone().cross(e1).normalize(),S=3.9;const at2=(a,b)=>ctr.clone().addScaledVector(e1,a*S).addScaledVector(e2,b*S);const fr=[];
  for(let i=-4;i<=4;i++){const w=Math.abs(i)==4?.030:.010;fr.push(tube([at2(i/4,-1),at2(i/4,0),at2(i/4,1)],w,{seg:2,rad:6}),tube([at2(-1,i/4),at2(0,i/4),at2(1,i/4)],w,{seg:2,rad:6}))}
  q.grid=mesh(merge(fr),mat({col,deep:col,rim,tr:true,op:.8,side:T.FrontSide}),{order:0});
  const pg=new T.BufferGeometry(),c4=[at2(-1,-1),at2(1,-1),at2(1,1),at2(-1,1)];pg.setAttribute('position',new T.Float32BufferAttribute(c4.flatMap(v=>[v.x,v.y,v.z]),3));pg.setAttribute('normal',new T.Float32BufferAttribute(c4.flatMap(()=>[n.x,n.y,n.z]),3));pg.setIndex([0,1,2,0,2,3]);
  q.pane=mesh(pg,mat({col,deep:col,rim:'#000000',tr:true,op:.10,side:T.DoubleSide}),{order:0});
  // sense of the curve about n, and its length in units of canal radius: converts relative rotation to fluid travel along uv.x
  const m=cu.getPointAt(.5),R=m.clone().sub(ctr);q.sg=Math.sign(cu.getTangentAt(.5).dot(n.clone().cross(R)));q.gain=R.length()/cu.getLength();q.ctr=ctr;q.at=p;q.top=m;q.n=n;
  for(const x of['pane','grid','core','cup','crista','nerve','duct','bone'])g.add(q[x]);g.k[k]=q}
 g.gang=mesh(merge([ell(V(-4.8,-.2,.6),[.7,.34,.34]),...Array.from({length:12},(_,i)=>{const j=m=>hash(i*5.3+m+900)-.5;return tube([V(-4.6,-.2+j(1)*.4,.6+j(2)*.4),V(-6,0+j(3)*.5,.7+j(4)*.5),V(-9,.4+j(3)*.6,.9+j(4)*.6),V(-14,.9+j(3)*.7,1.2+j(4)*.7)],.055,{seg:30,rad:7})})]),mat({col:'#f1d9a4',deep:'#9a6a2c',rim:'#ffeccb',spec:.3,noise:.25,nf:3,side:T.FrontSide}),{order:1});g.add(g.gang);
 const mm=()=>mat({col:'#d9a294',deep:'#7d3a33',rim:'#f3d2c2',fres:.6,op:.6,spec:1,gloss:110,vein:.5,vs:1.5,nf:1});
 g.ves=['a','b','c'].map((_,i)=>{const x=mesh(i==0?ell(LAB.utr,[1.25,1.0,2.0],new T.Euler(-.2,0,0)):i==1?tube([LAB.crusTop,V(-1.15,2.1,-1.6),LAB.crusBot,V(-.5,.7,-.8)],.52,{seg:40,rad:28}):ell(LAB.sac,[.95,1.0,1.05]),mm(),{order:4});g.add(x);return x});
 // on = 0..1 present, act = 0..1 stimulation, plane = 0..1, th = head angle about the canal axis (rad)
 g.set=(o={})=>{for(const k in g.k){const q=g.k[k],s=o[k]||{},a=s.on??1,e=s.act??0,pn=s.plane??0,dm=s.dim??0;
   q.duct.m.uOp.value=.62*a*(1-.45*dm);q.duct.m.uEm.value=.05+.32*e;q.bone.m.uOp.value=.12*a*(1-.5*dm);
   q.core.m.uOp.value=a;q.core.visible=a>.02;q.core.m.uEm.value=.12+.55*e;q.core.m.uPulse.value=(.10+.95*e)*a;q.core.m.uPT.value=-q.sg*(s.th??0)*q.gain*7*2.2+(o.idle??0);
   q.core.m.uCol.value.set(q.core.m.c0||(q.core.m.c0='#'+q.core.m.uCol.value.getHexString())).lerp(new T.Color('#6d5a4c'),dm*.6);
   for(const x of['crista','nerve'])q[x].m.uOp.value=a;q.crista.visible=q.nerve.visible=a>.5;q.nerve.m.uPulse.value=e*1.1;q.nerve.m.uPT.value=o.pt??0;q.cup.m.uOp.value=.6*a;
   const sh=(1-pn)*5;for(const x of['pane','grid']){q[x].position.copy(q.n).multiplyScalar(sh);q[x].visible=pn>.01}q.pane.m.uOp.value=.13*pn*(1+e*.8);q.grid.m.uOp.value=.75*pn}};
 g.set();return g}
