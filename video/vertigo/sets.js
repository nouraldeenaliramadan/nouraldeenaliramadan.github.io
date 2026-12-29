import {T,V,C,mat,mesh,inst,tube,merge,load,hash,lerp,clamp,ss} from './core.js';
import {crystal,crystalMat} from './anatomy.js';
const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S3=V(1,1,1),P3=V(0,0,0);
const put=(im,i,x,y,z,rx,ry,rz,sx,sy=sx,sz=sx)=>{M4.compose(P3.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S3.set(sx,sy,sz));im.setMatrixAt(i,M4)};
// ---- utricular macula ----
export function macula(){const g=new T.Group();
 const pr=[[0,-1.25],[.2,-1.2],[.36,-.95],[.4,-.6],[.33,-.25],[.27,0],[.2,.06],[0,.07]].map(a=>new T.Vector2(...a));
 const cell=new T.LatheGeometry(pr,18);
 const pts=[];for(let r=0;r<11;r++)for(let c=0;c<26;c++){pts.push([(c-12.5)*.8+(r%2)*.4+(hash(r*31+c)-.5)*.14,(r-5)*.72+(hash(r*17+c+5)-.5)*.14])}
 const hgt=(x,z)=>.55*Math.cos(x*.16)*Math.cos(z*.2)-.55;
 g.cells=inst(cell,mat({col:'#c95647',deep:'#5a1312',rim:'#f0a48c',spec:.75,gloss:60,noise:.32,nf:2.6,vein:.25,vs:1.4}),pts.length,1);
 const nuc=new T.SphereGeometry(.17,12,10);
 // stereocilia staircase + kinocilium
 const st=[];for(let i=0;i<8;i++){const h=lerp(.35,.95,i/7);for(const z of i%2?[-.05,.05]:[-.09,0,.09]){const q=new T.CylinderGeometry(.018,.022,h,6);q.translate(-.16+i*.045,h/2,z);st.push(q)}}
 g.bund=inst(merge(st),mat({col:'#ffc9a8',deep:'#a8523c',rim:'#ffe9d8',spec:.4}),pts.length,2);
 const under=[];for(let i=0;i<46;i++){const p=pts[(i*61)%pts.length],y=hgt(...p);under.push(tube([V(p[0],y-1.2,p[1]),V(p[0]+.2,y-1.9,p[1]),V(p[0]*.8+(hash(i)-.5),-3.3,p[1]*.6),V(p[0]*.45,-6,p[1]*.3)],.05,{seg:26,rad:6}))}
 g.nerve=mesh(merge(under),mat({col:'#f0cf8c',deep:'#8a5a22',pk:1.4,pw:.1}),{order:0});
 const bas=new T.BoxGeometry(23,.5,9.2,60,1,24);{const p=bas.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+hgt(p.getX(i),p.getZ(i))-1.45);bas.computeVertexNormals()}
 g.base=mesh(bas,mat({col:'#9d3c35',deep:'#3a0c0c',noise:.6,nf:1.3,spec:.6,vein:.5,vs:1}),{order:0});
 const gel=new T.BoxGeometry(22,.95,8.6,90,6,34);{const p=gel.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)+hgt(x,z)+1.25+(p.getY(i)>0?.08*Math.sin(x*1.7+z)*Math.cos(z*2.1):0))}gel.computeVertexNormals()}
 g.gel=mesh(gel,mat({col:'#d9b3c0',deep:'#8d4a63',rim:'#ffe7ef',fres:.6,op:.62,spec:.8,gloss:70}),{order:5});
 const N=1750;g.oto=inst(crystal(),crystalMat(),N,4);
 const o=[];for(let i=0;i<N;i++){const x=(hash(i)-.5)*21.6,z=(hash(i+4000)-.5)*8.3,s=.15+hash(i+900)**2*.2;o.push([x,1.78+hgt(x,z)+hash(i+77)*.42,z,hash(i+1)*6,hash(i+2)*6,hash(i+3)*6,s])}
 g.free=inst(crystal(),crystalMat(),18,6);
 g.add(g.cells,g.bund,g.nerve,g.base,g.gel,g.oto,g.free);
 g.set=({shear=0,free=0,ft=0,pulse=0,pt=0,glow=0}={})=>{
  pts.forEach((p,i)=>{const y=hgt(...p);put(g.cells,i,p[0],y,p[1],0,hash(i)*6,0,1);put(g.bund,i,p[0],y+.02,p[1],0,0,-shear*.55,1)});
  o.forEach((q,i)=>put(g.oto,i,q[0]+shear*.62,q[1]-Math.abs(shear)*.04,q[2],q[3],q[4],q[5]+shear*.12,q[6],q[6]*1.35,q[6]));
  g.gel.position.x=shear*.33;g.nerve.m.uPulse.value=pulse;g.nerve.m.uPT.value=pt;g.bund.m.uEm.value=glow;
  for(let i=0;i<18;i++){const a=hash(i+60)*6.283,r=.15+hash(i+61)*1.15,k=ss(free*1.5-hash(i+62)*.5),y0=2.1,s=.2+hash(i+63)*.13;const y=y0+k*(1.5+hash(i+64)*2.1)+Math.sin(ft*.8+i)*.12*k;
   put(g.free,i,r*Math.cos(a)*(1+k*.9)+k*ft*.10+1,y,r*Math.sin(a)*(1+k*.5)+1.4,i+ft*.35*k*(hash(i)-.3),i*2+ft*.3*k,i,free>0?s:0,s*1.35,s)}
  for(const k of['cells','bund','oto','free'])g[k].instanceMatrix.needsUpdate=true};
 g.set();return g}
// ---- schematic canal in its own plane: angle a, ampulla at AA ----
export const AA=-.62;
export function canal(){const g=new T.Group(),R=3;const ci=(a,r=R)=>V(r*Math.cos(a),r*Math.sin(a),0);
 class Ci extends T.Curve{getPoint(t){return ci(t*6.283185)}}
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const rad=u=>{const a=u*6.283185;return .46+.5*Math.exp(-((wrap(a-AA)/.2)**2))+.55*Math.exp(-((wrap(a-AA+.95)/.36)**2))};g.rad=a=>rad(((a/6.283185)%1+1)%1);
 const shell=(k,n)=>tube(new Ci(),u=>rad(u)*k,{seg:260,rad:n,closed:true});
 g.shell=mesh(shell(1,36),mat({col:'#d99082',deep:'#86302b',rim:'#f4cdbb',fres:.74,op:.62,spec:1.1,gloss:120,vein:.55,vs:1.6,nf:1}),{order:6});
 g.fluid=mesh(shell(.9,24),mat({col:'#8ed3c6',deep:'#2b7a6d',rim:'#d2f7ee',fres:.7,op:.3,spec:.2}),{order:3});
 const am=new T.Group();am.position.copy(ci(AA));am.rotation.z=AA+Math.PI/2; // local +y points to ring centre
 const cr=new T.SphereGeometry(1,40,24);cr.scale(.34,.34,.74);cr.translate(0,-.86,0);
 g.crista=mesh(cr,mat({col:'#b9473a',deep:'#521110',rim:'#eaa08a',noise:.4,nf:5,spec:.8,vein:.4,vs:1}),{order:1});
 const cu=new T.SphereGeometry(1,48,60);cu.scale(.17,.76,.72);cu.translate(0,.1,0);
 g.cup=mesh(cu,mat({col:'#ffd9a0',deep:'#b0662c',rim:'#fff0cf',fres:.55,op:.72,spec:.9,gloss:80}),{order:4});g.cup.m.uBendY.value.set(-.66,.86);
 const hc=new T.ConeGeometry(.013,.5,6);hc.translate(0,.25,0);g.hair=inst(hc,mat({col:'#ffcaa6',deep:'#a65236',rim:'#fff'}),84,2);
 g.nv=mesh(merge(Array.from({length:14},(_,i)=>{const z=(hash(i)-.5)*.9;return tube([V((hash(i+3)-.5)*.3,-.72,z),V(0,-1.25,z*.7),V(.35,-1.9,z*.4),V(.9,-3.4,z*.3)],.042,{seg:30,rad:6})})),mat({col:'#f2d28f',deep:'#8d5c22',pk:1.7,pw:.1}),{order:1});
 am.add(g.crista,g.cup,g.hair,g.nv);g.am=am;
 const N=300;g.part=inst(new T.SphereGeometry(1,8,6),mat({col:'#cdf3ea',deep:'#63b5a6',rim:'#fff',emi:C.blue}),N,3);g.part.m.uEm.value=.5;
 g.deb=inst(crystal(),crystalMat(),26,4);
 g.add(g.shell,g.fluid,am,g.part,g.deb);
 g.set=({rot=0,flow=0,bend=0,deb=null,debA=1,fluid=.3,pulse=0,pt=0}={})=>{g.rotation.z=rot;g.cup.m.uBend.value.set(bend,0,0);
  for(let i=0;i<84;i++){const x=(hash(i)-.5)*.26,z=(hash(i+200)-.5)*.95;const y=-.92+.42*Math.sqrt(Math.max(0,1-(x/.36)**2-(z/.78)**2));put(g.hair,i,x*.8,y-.04,z,z*.25,0,-bend*1.1,1)}g.hair.instanceMatrix.needsUpdate=true;
  for(let i=0;i<N;i++){let a=hash(i)*6.283+flow;const da=wrap(a-AA);let r=g.rad(a)*.74*Math.sqrt(hash(i+500)),f=hash(i+900)*6.283;const near=Math.exp(-((da/.075)**2));put(g.part,i,(R+r*Math.cos(f))*Math.cos(a),(R+r*Math.cos(f))*Math.sin(a),r*Math.sin(f),0,0,0,.028*(1-near))}g.part.instanceMatrix.needsUpdate=true;
  for(let i=0;i<26;i++){if(deb===null){put(g.deb,i,0,0,0,0,0,0,0);continue}const a=deb+(hash(i+20)-.5)*.34,down=Math.atan2(-1,0)-rot;const rr=g.rad(a)*.62;const c=ci(a);const nx=Math.cos(a),ny=Math.sin(a);const gx=Math.cos(down),gy=Math.sin(down);const off=(gx*nx+gy*ny)*rr*(.55+hash(i+40)*.45)-(hash(i+44)-.5)*.2;const s=(.075+hash(i+50)*.05)*debA;put(g.deb,i,c.x+nx*off,c.y+ny*off,(hash(i+60)-.5)*.42,i,i*2+deb*3,i*3+deb*5,s,s*1.35,s)}g.deb.instanceMatrix.needsUpdate=true;
  g.fluid.m.uOp.value=fluid;g.nv.m.uPulse.value=pulse;g.nv.m.uPT.value=pt};
 g.set();return g}
// ---- standing body, origin between the feet, mm ----
export async function body(){const g=new T.Group(),o={org:[0,-78,40]};
 const n=['skin','ctx','cbl','med','pons','heart','art','vei'];const f=['skin','cortex','cerebellum','medulla','pons','heart','art','vei'];
 const gs=await Promise.all(f.map((x,i)=>load(x,{...o,skin:x=='skin',cav:![0,6,7].includes(i),filt:x=='pons'||x=='cortex'?(a,y)=>y>1450:x=='art'?(a,y)=>y<780||Math.abs(a)<(y>1290?118:128):null})));
 const art={col:'#b3261f',deep:'#4a0b09',rim:'#e88a72',spec:.8,gloss:60,py:1,po:1290,pk:.0021,pw:.10,pcol:'#ff8a6a',tr:true,side:T.FrontSide};
 const ms=[{col:'#c9b9a4',deep:'#6b5a48',rim:'#f1e4d0',fres:1,op:.3,spec:.2,gloss:30,side:T.FrontSide},...Array(4).fill({col:'#cf8c7e',deep:'#5c1c1b',rim:'#d9b8a4',cav:1.3,spec:.5,tr:true,side:T.FrontSide}),{...art,tr:false,side:T.DoubleSide,col:'#9c3029',cav:.6,noise:.25,nf:.09,vein:.3,vs:.7,py:0,pk:1},art,{...art,col:'#4a3350',deep:'#1c1024',rim:'#a58bb0',pcol:'#8f6f9a'}];
 n.forEach((k,i)=>{g[k]=mesh(gs[i],mat(ms[i]),{pre:n[i]!='heart',order:i?5:20});g[k].base=ms[i];g.add(g[k])});
 g.keys=n;g.skin.m.uVeil.value.set(0,790,95);
 g.prop=mesh(merge([1,-1].map(s=>tube([V(100*s,20,60),V(108*s,120,20),V(92*s,450,20),V(80*s,700,20),V(50*s,900,10),V(5*s,1050,-20),V(3*s,1250,-40),V(2*s,1430,10),V(3*s,1520,20)],5.5,{seg:140,rad:8}))),mat({col:'#9adccf',deep:'#2f8577',rim:'#dcfaf3',tr:true,op:0,pk:3,pw:.09,pcol:'#d8fff5',side:T.FrontSide}),{order:7});
 g.add(g.prop);
 // cervical segments missing from the source model: common carotid to bifurcation, and proximal vertebral
 g.neck=mesh(merge([1,-1].flatMap(q=>[tube([V(16*q,1444,69),V(17.5*q,1456,67),V(24*q,1478,65),V(32*q,1498,65),V(36*q,1520,65.5)],3.1,{seg:60,rad:16}),tube([V(38*q,1424,50),V(31*q,1440,46),V(20*q,1458,42),V(15*q,1474,41.5),V(16*q,1492,40)],2,{seg:50,rad:12})])),mat(ms[6]),{order:5,pre:true});g.add(g.neck);
 g.look=(o={})=>{for(const k of n){const v=o[k]??0,a=Array.isArray(v)?v[0]:v,m=g[k].m;g[k].visible=a>.005;m.uOp.value=a;m.uEm.value=Array.isArray(v)?v[1]:0;m.uEmi.value.set((Array.isArray(v)&&v[2])||C.gold);m.uFres.value=k=='skin'?1:(o.xr?.[k]??0)}
  // arterial pulse wave leaves the heart; `des` pales the arteries above the neck, `pool` distends the leg veins
  g.art.m.uPulse.value=(o.pulse??.75);g.art.m.uPT.value=o.bt??0;g.art.m.uDes.value=o.des??0;const pv=g.vei.m;g.neck.visible=g.art.visible;for(const u of['uPulse','uPT','uDes','uOp'])g.neck.m[u].value=g.art.m[u].value;pv.uInflate.value=(o.pool??0)*5;pv.uInfY.value=950;pv.uPulse.value=0;
  g.prop.visible=(o.prop??0)>.01;g.prop.m.uOp.value=(o.prop??0)*.75;g.prop.m.uPulse.value=o.prop??0;g.prop.m.uPT.value=o.pt??0;g.rotation.set(0,0,0);g.position.set(0,0,0)};
 g.look();return g}

// ---- inside an artery: endothelium, red cells (biconcave, Evans profile), a few leukocytes, optional thrombus ----
export function lumen(){const g=new T.Group(),LZ=26;
 const prof=[];for(let i=0;i<=11;i++){const r=Math.sin(i/11*Math.PI/2);prof.push(new T.Vector2(r,.5*Math.sqrt(Math.max(0,1-r*r))*(.21+2.0*r*r-1.12*r**4)*.72))}
 const pts=[];for(let i=0;i<=11;i++)pts.push(new T.Vector2(prof[i].x,-prof[i].y));for(let i=10;i>=0;i--)pts.push(prof[i].clone());
 const rb=new T.LatheGeometry(pts,40);
 // cells ride in parallel laminae (hex lattice, one velocity per lane) so they stay packed without passing through each other
 const LN=[];for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){const x=.67*(a+b/2)+.05*(hash(a*31+b*7+99)-.5),y=.67*.866*b+.05*(hash(a*17+b*5+400)-.5);if(Math.hypot(x,y)<2.72)LN.push([x,y])}
 const PZ=.72,NZ=Math.floor(LZ/PZ),NC=LN.length*NZ;
 g.rbc=inst(rb,mat({col:'#a5120f',deep:'#3d0303',rim:'#e2604a',spec:.55,gloss:38,noise:.10,nf:.9}),NC,2);
 const wg=new T.IcosahedronGeometry(1,24);{const p=wg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*13+1)*Math.sin(y*12)*Math.sin(z*14);p.setXYZ(i,x*k,y*k,z*k)}wg.computeVertexNormals()}
 g.wbc=inst(wg,mat({col:'#d9c7b4',deep:'#7c6250',rim:'#fff0df',spec:.4,noise:.7,nf:2.6}),5,2);
 const wa=new T.CylinderGeometry(1,1,LZ,96,120,true);wa.rotateX(Math.PI/2);{const p=wa.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x),k=3.2+.10*Math.sin(a*9+z*.25)+.07*Math.sin(a*17-z*.4)+.12*Math.sin(z*.6+a);p.setXY(i,x*k,y*k)}wa.computeVertexNormals()}
 g.wall=mesh(wa,mat({col:'#a8483c',deep:'#430d0b',rim:'#e0917a',spec:.7,gloss:34,noise:.35,nf:1.1,vein:.35,vs:.8,side:T.DoubleSide}),{order:0});
 const fb=[];for(let i=0;i<260;i++){const a=hash(i)*6.28,b=hash(i+50.5)*6.28,r=3.1;fb.push(tube([V(r*Math.cos(a),r*Math.sin(a),-9+hash(i+3)*3),V((hash(i+4)-.5)*4,(hash(i+5)-.5)*4,-8.2+hash(i+6)*2.5),V((hash(i+24)-.5)*4,(hash(i+25)-.5)*4,-8.2+hash(i+26)*2.5),V(r*Math.cos(b),r*Math.sin(b),-9+hash(i+7)*3)],.006+hash(i+8.3)**3*.016,{seg:20,rad:5}))}
 g.fib=mesh(merge(fb),mat({col:'#d39a80',deep:'#6d2c22',rim:'#ffd9c0',spec:.6}),{order:3});
 g.clot=inst(rb,mat({col:'#7d0f10',deep:'#260202',rim:'#b5483c',spec:.5,gloss:30,noise:.15,nf:1}),620,2);
 for(let i=0;i<620;i++){const r=3.05*Math.sqrt(hash(i+11)),a=hash(i+12)*6.283;put(g.clot,i,r*Math.cos(a),r*Math.sin(a),-9.2+hash(i+13)*2.6*(1-.35*(1-r/3.05)),hash(i)*6,hash(i+1)*6,hash(i+2)*6,.34+hash(i+14)*.07)}
 g.add(g.wall,g.rbc,g.wbc,g.fib,g.clot);for(const m of [g.rbc,g.wbc,g.wall,g.fib,g.clot])m.m.uFog.value.set(7,21);
 // s = distance the stream has travelled, den = haematocrit-like density 0..1
 g.set=({s=0,den=1,t=0,clot=0,cz=9}={})=>{for(let i=0;i<NC;i++){const l=i%LN.length;let[x,y]=LN[l];const R0=Math.hypot(x,y)/2.72;const v=1.25-.8*R0*R0,L0=NZ*PZ;let z=9-(((Math.floor(i/LN.length)+hash(l+7))*PZ+s*v)%L0+L0)%L0;const show=(z<cz-.35&&!(clot>0&&z<-6.4)?1:0)*(hash(i+8)<.93?ss((den*1.02-hash(i+8)*1.0)*50):0);const u=ss((z-(cz-4.5))/3),r=Math.hypot(x,y)||1e-3,k=Math.max(r,1.15)/r;x*=1+(k-1)*u;y*=1+(k-1)*u;const w=s*v*.4;put(g.rbc,i,x+.03*Math.sin(t*.7+i),y+.03*Math.cos(t*.6+i*2),z,hash(i+1)*6.28+w*(.5+hash(i+2)),hash(i+3)*6.28+w*.3,hash(i+4)*6.28+w*(.4+hash(i+9)*.5),.345*show)}
  for(let i=0;i<5;i++){const a=hash(i+70)*6.283;let z=9-((hash(i+71)*LZ+s*.6)%LZ+LZ)%LZ;put(g.wbc,i,2.2*Math.cos(a),2.2*Math.sin(a),clot&&z<-5.6?-99:z,s*.2+i,s*.15,i,.56*ss((cz-z-2.4)/1.6))}g.rbc.instanceMatrix.needsUpdate=g.wbc.instanceMatrix.needsUpdate=true;g.clot.visible=g.fib.visible=clot>0;g.clot.m.uOp.value=g.fib.m.uOp.value=clot;};
 g.set();return g}
