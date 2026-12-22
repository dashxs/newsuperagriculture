// New Super Agriculture Engineers: 3D world
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const RED=0xd31a14,REDD=0x9c100c,GREEN=0x1fa04a,BLACK=0x17171a,STEEL=0x8d9196,YEL=0xf0a818,CREAM=0xe9e0cb;
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R();
const TAU=Math.PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

const M={
  paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.12}),
  matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.92}),
  leaf:new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),
};
// Collects coloured primitives into one mesh, so a whole machine is one draw call
class Kit{
  constructor(m=M.paint){this.m=m;this.g=[]}
  add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1)));
    const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);
    g.setAttribute('color',new T.BufferAttribute(a,3));this.g.push(g);return this}
  box(w,h,d,c,x,y,z,rx,ry,rz){return this.add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
  cyl(r,h,c,x,y,z,rx,ry,rz,r2=r,s=16){return this.add(new T.CylinderGeometry(r2,r,h,s),c,x,y,z,rx,ry,rz)}
  ball(r,c,x,y,z,s=12){return this.add(new T.SphereGeometry(r,s,Math.ceil(s*.7)),c,x,y,z)}
  bar(a,b,r,c,s=8){const d=b.clone().sub(a),g=new T.CylinderGeometry(r,r,d.length(),s);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const m=a.clone().add(b).multiplyScalar(.5);return this.add(g,c,m.x,m.y,m.z)}
  beam(a,b,w,h,c){const d=b.clone().sub(a),g=new T.BoxGeometry(w,d.length(),h);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const m=a.clone().add(b).multiplyScalar(.5);return this.add(g,c,m.x,m.y,m.z)}
  plate(p,t,c,x,y,z,bev=.012){const s=new T.Shape(p.map(q=>new T.Vector2(q[0],q[1])));return this.add(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:!!bev,bevelSize:bev,bevelThickness:bev,bevelSegments:1}),c,x,y,z-t/2)}
  tube(p,r,c,n=24){return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(p),n,r,7),c)}
  mesh(shadow=true){const m=new T.Mesh(mergeGeometries(this.g),this.m);m.castShadow=m.receiveShadow=shadow;return m}
}
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const DF='"Barlow Condensed",Impact,"Arial Narrow",sans-serif';
function noiseTex(base,vary,dots,rep){
  const t=cv(512,512,(g)=>{g.fillStyle=base;g.fillRect(0,0,512,512);
    for(let i=0;i<dots;i++){g.fillStyle=vary[i%vary.length];g.globalAlpha=rr(.08,.4);const s=rr(1,7);g.beginPath();g.ellipse(R()*512,R()*512,s,s*rr(.4,1),R()*3,0,TAU);g.fill()}});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t}
function brickTex(){ // herringbone yard bricks, as in the workshop videos
  const t=cv(512,512,(g)=>{g.fillStyle='#574840';g.fillRect(0,0,512,512);const u=32,cols=['#8d6f5f','#97796a','#80655a','#a08070','#8a7468'];
    for(let y=-4;y<20;y++)for(let x=-4;x<20;x++){const k=((x-y)%4+4)%4;if(k===0){g.fillStyle=cols[R()*5|0];g.fillRect(x*u+1.5,y*u+1.5,u*2-3,u-3)}else if(k===2){g.fillStyle=cols[R()*5|0];g.fillRect(x*u+1.5,y*u+1.5-u,u-3,u*2-3)}}});
  t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function sticker(g,w,h,bg,fg,l1,l2){g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=`800 ${h*(l2?.52:.7)}px ${DF}`;g.fillText(l1,w/2,h*(l2?.34:.54),w*.94);if(l2){g.font=`800 ${h*.25}px ${DF}`;g.fillText(l2,w/2,h*.77,w*.94)}}
let TX;
function textures(){
  TX={side:cv(512,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#ffd34a';g.textAlign='center';g.font=`800 92px ${DF}`;g.fillText('NEW SUPER',w/2,86,w-10);g.fillStyle='#fff';g.font=`800 40px ${DF}`;g.fillText('AGRICULTURE ENGINEERS',w/2,138,w-10)}),
  hop:cv(1024,150,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`800 104px ${DF}`;g.fillText('NEW SUPER AGRI. ENGG. MRT',w/2,h/2+6,w*.74);for(const x of [66,w-66]){g.fillStyle='#ffd21e';g.beginPath();g.moveTo(x,28);g.lineTo(x+50,118);g.lineTo(x-50,118);g.fill();g.fillStyle='#111';g.fillRect(x-5,58,10,32);g.fillRect(x-5,96,10,10)}}),
  hopw:cv(1024,150,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#c71912';g.textAlign='center';g.textBaseline='middle';g.font=`800 92px ${DF}`;g.fillText('NEW SUPER',w/2,54,w*.6);g.fillStyle='#1d3f8f';g.font=`800 46px ${DF}`;g.fillText('AGRICULTURE ENGG.',w/2,120,w*.6)}),
  dig:cv(768,96,(g,w,h)=>sticker(g,w,h,'#fff','#c71912','POTATO DIGGER')),
  sign:cv(2048,300,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#c91a13');q.addColorStop(1,'#8d0f0b');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#f2b632';g.lineWidth=14;g.strokeRect(12,12,w-24,h-24);g.fillStyle='#fff';g.textAlign='center';g.font=`800 150px ${DF}`;g.fillText('NEW SUPER AGRICULTURE ENGINEERS',w/2+130,160,w-460);g.fillStyle='#ffd86b';g.font=`800 72px ${DF}`;g.fillText('MEERUT, UP  |  82189 04195  |  ISO 9001:2015',w/2+130,250,w-460)}),
  gate:cv(1024,150,(g,w,h)=>{sticker(g,w,h,'#17508f','#fff','NEW SUPER','POTATO PLANTER | POTATO DIGGER | GROUNDNUT MACHINES')})};
}
const decal=(t,w,h,x,y,z,ry=0,rx=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.set(rx,ry,0,'YXZ');m.position.set(x,y,z);return m};

function wheel(r,w,rim,lug=true){
  const k=new Kit(M.matte),n=Math.round(r*26);
  k.add(new T.TorusGeometry(r-w*.36,w*.42,10,30),0x1b1b1d);k.cyl(r*.9,w*.8,0x1b1b1d,0,0,0,Math.PI/2,0,0,r*.9,30);
  if(lug)for(let i=0;i<n;i++){const a=i/n*TAU;for(const s of [-1,1])k.add(new T.BoxGeometry(.05,.07,w*.56).applyMatrix4(new T.Matrix4().makeRotationY(s*.6)),0x202023,Math.cos(a+s*.06)*r,Math.sin(a+s*.06)*r,s*w*.24,0,0,a+Math.PI/2)}
  k.cyl(r*.56,w*.86,rim,0,0,0,Math.PI/2,0,0,r*.56,24);k.cyl(r*.44,w*.9,0x6b6b6b,0,0,0,Math.PI/2,0,0,r*.44,24);k.cyl(r*.17,w,rim,0,0,0,Math.PI/2);
  const m=k.mesh();m.userData.r=r;return m}
function person(shirt,pants,pose='stand',cap){
  const k=new Kit(M.matte),sk=0x8a5a3c,sit=pose==='sit',h=sit?.5:.88;
  for(const s of [-1,1]){
    if(sit){k.beam(V(0,h,s*.1),V(.42,h,s*.11),.15,.15,pants);k.beam(V(.42,h,s*.11),V(.46,.08,s*.11),.13,.13,pants);k.bar(V(.02,h+.5,s*.21),V(.42,h+.34,s*.12),.05,shirt)}
    else{k.bar(V(0,h,s*.09),V(0,.06,s*.11),.082,pants);k.box(.25,.08,.1,0x2b2320,.05,.04,s*.11);
      const e=pose==='work'?V(.42,h+.28,s*.16):V(.04,h+.02,s*.29);k.bar(V(0,h+.52,s*.2),e,.05,shirt);k.ball(.055,sk,e.x,e.y,e.z,8)}
  }
  k.add(new T.CapsuleGeometry(.165,.34,4,12),shirt,0,h+.3,0);k.cyl(.06,.12,sk,0,h+.6,0);k.ball(.125,sk,0,h+.75,0);k.ball(.132,cap||0x17120f,-.02,h+.79,0);
  if(cap)k.cyl(.17,.03,cap,.03,h+.8,0);
  return k.mesh()}

function tractor(body,canopy,rim,trim=0x222222){
  const g=new T.Group(),k=new Kit();
  k.add(new T.CapsuleGeometry(.36,1.15,6,16),body,1.02,1.2,0,0,0,Math.PI/2);k.box(1.5,.42,.7,body,1.02,1.02,0);k.box(.06,.62,.6,0x141414,1.8,1.1,0);
  for(const s of [-1,1]){k.box(1.1,.07,.02,trim,1.0,1.3,s*.362);k.cyl(.075,.05,0xfff3c8,1.84,1.28,s*.2,0,0,Math.PI/2);k.box(.7,.26,.03,0x18181a,.98,1.0,s*.36)}
  k.box(2.5,.36,.42,0x2a2c2e,.55,.72,0);k.box(.5,.5,.62,0x2a2c2e,-.72,.78,0);k.box(.14,.18,1.25,0x2a2c2e,1.42,.5,0);k.cyl(.12,1.5,0x2a2c2e,-.78,.8,0,Math.PI/2);
  k.cyl(.04,.95,0x2a2a2a,.72,1.98,.24);k.cyl(.055,.3,0x444444,.72,2.1,.24);
  k.box(.18,.5,.5,0x222222,.12,1.32,0);k.bar(V(.08,1.45,0),V(-.16,1.68,0),.022,0x222222);k.add(new T.TorusGeometry(.19,.022,8,22),0x161616,-.17,1.7,0,0,Math.PI/2,0);
  k.box(.5,.1,.5,0x1b1b1b,-.72,1.22,0);k.box(.1,.5,.5,0x1b1b1b,-.98,1.46,0);k.box(.75,.05,1.0,0x333333,-.18,.82,0);
  for(const s of [-1,1]){const a=[];for(let i=0;i<=9;i++){const t=.25+i/9*2.35;a.push(V(-.78+Math.cos(t)*.86,.8+Math.sin(t)*.86,s*.74))}for(let i=0;i<9;i++)k.beam(a[i],a[i+1],.04,.42,body)}
  for(const x of [-1.25,.12])for(const s of [-1,1])k.bar(V(x,1.1,s*.56),V(x,2.52,s*.56),.028,0x222222);
  k.box(1.85,.06,1.5,canopy,-.56,2.56,0);k.box(1.7,.05,1.3,canopy,-.56,2.61,0);for(const s of [-1,1])k.box(1.85,.14,.03,canopy,-.56,2.5,s*.75);k.box(.03,.14,1.5,canopy,.36,2.5,0);
  for(const s of [-1,1])k.bar(V(-1,.6,s*.35),V(-1.75,.5,s*.42),.035,0x222222);k.bar(V(-1,1.05,0),V(-1.75,1.2,0),.03,0x222222);
  g.add(k.mesh());const w=[];
  for(const s of [-1,1]){let a=wheel(.8,.42,rim);a.position.set(-.78,.8,s*.74);g.add(a);w.push(a);a=wheel(.46,.26,rim);a.position.set(1.42,.46,s*.7);g.add(a);w.push(a)}
  const d=person(0xd8d2c6,0x3b3f52,'sit');d.position.set(-.72,.78,0);g.add(d);g.userData.w=w;return g}

function notched(r,t){const p=[];for(let i=0;i<72;i++){const a=i/72*TAU,q=i%9<2?r*.84:r;p.push(new T.Vector2(Math.cos(a)*q,Math.sin(a)*q))}return new T.ExtrudeGeometry(new T.Shape(p),{depth:t,bevelEnabled:false})}
const RODS=30;
function digger(c=RED,live=false){
  const g=new T.Group(),k=new Kit(),dk=new T.Color(c).multiplyScalar(.72).getHex(),W=.86;
  const P=[[1.2,.16],[1.28,.44],[.78,.98],[-1.05,1.1],[-1.42,.98],[-1.3,.72],[-.1,.24]];
  for(const s of [-1,1]){k.plate(P,.035,c,0,0,s*W);k.beam(V(1.2,.5,s*(W+.04)),V(-1.35,1.08,s*(W+.04)),.06,.05,c);
    k.box(.1,.42,.07,c,.35,1.22,s*W);k.box(.1,.42,.07,c,-.85,1.28,s*W);
    k.add(notched(.4,.03),0x26272a,1.28,.33,s*(W+.17)-.015);k.cyl(.09,.16,c,1.28,.33,s*(W+.15),Math.PI/2);k.beam(V(1.28,.36,s*(W+.08)),V(.8,1.05,s*(W+.02)),.09,.06,c);
    k.beam(V(1.05,1.0,s*.42),V(.95,1.62,0),.07,.07,c);k.beam(V(.95,1.62,0),V(-.2,1.32,s*W),.05,.05,c);k.box(.16,.26,.05,c,1.22,.62,s*.45);
    k.cyl(.2,.1,0x232326,-1.02,.3,s*.62,Math.PI/2,0,0,.2,20);k.cyl(.1,.12,c,-1.02,.3,s*.62,Math.PI/2);k.beam(V(-1.02,.3,s*.7),V(-1.0,.8,s*.8),.06,.05,c)}
  k.cyl(.075,W*2+.1,c,.35,1.44,0,Math.PI/2);k.cyl(.075,W*2+.1,c,-.85,1.5,0,Math.PI/2);k.cyl(.06,W*2,STEEL,.98,1.02,0,Math.PI/2);k.box(.2,.14,W*2,c,.78,.98,0);k.box(.42,.05,W*2-.1,STEEL,1.12,.14,0,0,0,-.35);
  k.cyl(.11,.5,c,.72,1.08,0,0,0,Math.PI/2);k.box(.3,.3,.3,dk,.42,1.1,0);k.bar(V(.9,1.05,0),V(1.7,.85,0),.045,0x1c1c1e);
  const z=W+.09;for(const q of [[.5,1.1,.12],[-1.1,1.06,.1]]){k.cyl(q[2],.07,0x1c1c1f,q[0],q[1],z,Math.PI/2,0,0,q[2],24);k.cyl(q[2]*.45,.1,0xb9bdc2,q[0],q[1],z,Math.PI/2)}
  k.beam(V(.5,1.22,z),V(-1.1,1.16,z),.02,.06,0x1c1c1f);k.beam(V(.5,.98,z),V(-1.1,.96,z),.02,.06,0x1c1c1f);
  g.add(k.mesh());
  const rg=new T.CylinderGeometry(.016,.016,W*2-.06,6).rotateX(Math.PI/2),rm=new T.InstancedMesh(rg,new T.MeshStandardMaterial({color:new T.Color(c).multiplyScalar(.85),roughness:.4,metalness:.3}),RODS);
  const o=new T.Object3D(),setR=f=>{for(let i=0;i<RODS;i++){const t=((i+f)%RODS)/RODS;o.position.set(1.0-t*2.25,.24+t*.66,0);o.updateMatrix();rm.setMatrixAt(i,o.matrix)}rm.instanceMatrix.needsUpdate=true};
  setR(0);rm.castShadow=true;rm.frustumCulled=false;g.add(rm);g.userData.rods=setR;
  g.add(decal(TX.side,.92,.29,-.2,.6,W+.034,0),decal(TX.side,.92,.29,-.2,.6,-W-.034,Math.PI));g.add(decal(TX.dig,1.1,.13,.885,.98,0,Math.PI/2));
  if(live){const n=26,pm=new T.InstancedMesh(new T.IcosahedronGeometry(.055,1),new T.MeshStandardMaterial({color:0xd9b16a,roughness:.8}),n),ph=[...Array(n)].map(()=>[R(),rr(-.72,.72),rr(.7,1.3)]);pm.castShadow=true;pm.frustumCulled=false;
    g.userData.pot=t=>{ph.forEach((q,i)=>{const u=(q[0]+t*.28)%1;let x,y;if(u<.82){const v=u/.82;x=.95-v*2.2;y=.32+v*.66+Math.abs(Math.sin(v*40*q[2]))*.05}else{const v=(u-.82)/.18;x=-1.25-v*.5;y=.98-v*v*.9}o.position.set(x,y,q[1]);o.rotation.set(u*30,u*17,0);o.scale.set(1.2*q[2],q[2],q[2]);o.updateMatrix();pm.setMatrixAt(i,o.matrix)});o.scale.set(1,1,1);o.rotation.set(0,0,0);pm.instanceMatrix.needsUpdate=true};g.userData.pot(0);g.add(pm)}
  return g}

function planter(c=RED,tex){
  const g=new T.Group(),k=new Kit(),white=c!==RED,fr=0x4a4d50,B=white?RED:c;
  const h=new T.CylinderGeometry(1,.62,.66,4,1).rotateY(Math.PI/4);h.scale(.82,1,1.62);h.computeVertexNormals();k.add(h.toNonIndexed(),c,0,1.42,0);
  for(const s of [-1,1]){k.box(1.2,.1,.06,c,0,1.77,s*1.15);k.box(.06,.2,2.34,c,s*.59,1.78,0);k.beam(V(s*.3,1.1,.72),V(s*.42,.62,.72),.08,.08,B);k.beam(V(s*.3,1.1,-.72),V(s*.42,.62,-.72),.08,.08,B)}
  k.box(1.1,.02,2.2,0x3a2a1c,0,1.7,0);
  // the two slotted cup-belt covers on top of the hopper
  for(const s of [-1,1]){const zc=s*.42;for(let i=0;i<6;i++){const z=zc+(i-2.5)*.115;k.tube([V(-.3,1.72,z),V(-.33,2.1,z),V(-.2,2.34,z),V(.04,2.4,z),V(.24,2.28,z),V(.3,1.8,z)],.028,B,20)}
    k.box(.1,.12,.7,B,-.31,1.84,zc);k.cyl(.13,.62,0x2a2a2a,0,2.12,zc,Math.PI/2);k.box(.26,.75,.56,0x3a3a3c,.02,1.95,zc);k.box(.2,.7,.2,B,.05,.86,zc)}
  k.box(.12,.12,2.5,fr,.42,.6,0);k.box(.12,.12,2.5,fr,-.5,.6,0);for(const s of [-1,1])for(const z of [.35,1.05])k.box(1.05,.09,.09,fr,-.04,.6,s*z);
  for(const z of [-1.1,0,1.1]){k.box(.09,.62,.09,fr,-.62,.46,z);k.cyl(.3,.03,0x767c82,-.72,.27,z,Math.PI/2,z>=0?.55:-.55,0,.3,26);k.cyl(.07,.1,0x33363a,-.72,.27,z,Math.PI/2,z>=0?.55:-.55);k.beam(V(-.62,.24,z),V(-1.02,.3,z+.12),.06,.02,STEEL)}
  k.box(.34,.05,.62,STEEL,-.82,.64,0);for(const s of [-1,1]){k.box(.24,.44,.05,B,.5,.3,s*.42);k.beam(V(.42,.62,s*.42),V(.95,.62,s*.42),.07,.07,fr);k.beam(V(.95,.62,s*.42),V(.95,1.4,0),.06,.06,B)}
  k.beam(V(.95,1.4,0),V(.45,1.3,0),.06,.06,B);k.add(new T.CylinderGeometry(.17,.17,.5,14),0xeeeeee,-.28,1.02,1.0,0,0,.3);
  g.add(k.mesh());const w=[];for(const s of [-1,1]){const a=wheel(.36,.17,white?RED:0x777777);a.position.set(.12,.36,s*1.3);g.add(a);w.push(a)}g.userData.w=w;
  g.add(decal(tex||TX.hop,2.2,.31,-.7,1.55,0,-Math.PI/2,-.0));g.children.at(-1).rotation.set(.35*0,-Math.PI/2,0);g.children.at(-1).position.set(-.635,1.77,0);g.children.at(-1).scale.set(1,.62,1);
  for(const s of [-1,1])g.add(decal(TX.side,.7,.24,0,1.5,s*1.1,s>0?0:Math.PI,s*.0));
  const n=110,pm=new T.InstancedMesh(new T.IcosahedronGeometry(.07,1),new T.MeshStandardMaterial({color:0xcf9f5c,roughness:.85}),n),o=new T.Object3D();for(let i=0;i<n;i++){o.position.set(rr(-.5,.5),1.72+rr(0,.07),rr(-1.07,1.07));o.scale.set(rr(.8,1.4),rr(.7,1),rr(.8,1.2));o.rotation.y=R()*6;o.updateMatrix();pm.setMatrixAt(i,o.matrix)}g.add(pm);return g}

function truck(){
  const g=new T.Group(),k=new Kit(),gr=0x1d7a45,rd=0xc3281c;
  k.box(9.4,.24,.9,0x2a2c2e,0,.95,0);k.box(6.6,.12,2.5,0x6d4a2c,-1.3,1.18,0);
  for(const s of [-1,1]){for(let i=0;i<9;i++)k.box(.09,2.0,.09,gr,-4.55+i*.81,2.2,s*1.24);for(let j=0;j<6;j++)k.box(6.6,.2,.05,j%2?rd:0xd8502a,-1.3,1.42+j*.32,s*1.24);k.box(6.7,.13,.12,YEL,-1.3,3.24,s*1.24);k.box(6.6,.2,.08,gr,-1.3,1.12,s*1.27)}
  k.box(.09,2.1,2.5,gr,2.0,2.22,0);k.box(.08,.85,2.4,0x5c7a4a,-4.68,.82,0);k.box(.1,.08,2.5,YEL,-4.68,1.26,0);
  k.box(1.7,1.55,2.4,0xe8901c,3.55,2.05,0);k.box(1.9,.75,2.4,rd,3.6,1.1,0);k.box(1.8,.12,2.5,gr,3.5,2.88,0);k.box(1.1,.4,2.3,YEL,3.2,3.12,0);
  k.box(.04,.72,2.05,0x1d2c36,4.41,2.25,0);for(const s of [-1,1]){k.box(.95,.6,.03,0x1d2c36,3.7,2.25,s*1.21);k.cyl(.13,.06,0xfff3c8,4.56,1.1,s*.85,0,0,Math.PI/2);k.box(.05,.5,.18,0x222222,4.5,2.1,s*1.38)}
  k.box(.12,.3,2.5,0x26282a,4.62,.7,0);for(let i=0;i<7;i++)k.box(.05,.1,.22,[YEL,gr,0xffffff][i%3],4.57,1.42,(i-3)*.3);
  g.add(k.mesh());for(const x of [3.3,-2.2,-3.45])for(const s of [-1,1]){const w=wheel(.52,.34,0xc8a02a,false);w.position.set(x,.52,s*1.0);g.add(w)}
  g.add(decal(TX.gate,3.6,.52,-1.3,2.4,1.3,0),decal(TX.gate,3.6,.52,-1.3,2.4,-1.3,Math.PI));return g}

function crane(){
  const g=new T.Group(),k=new Kit(),y=0xe39a12;
  k.box(4.2,.4,1.1,y,0,.95,0);k.box(1.5,1.0,1.3,y,-1.45,1.5,0);for(let i=0;i<6;i++)k.box(.03,.08,1.1,0x33291a,-2.22,1.2+i*.13,0);
  k.box(1.15,.1,1.25,y,-.35,2.85,0);k.box(1.1,.5,1.2,y,-.35,1.4,0);for(const a of [-.88,.18])for(const s of [-1,1])k.box(.07,1.25,.07,y,a,2.25,s*.58);k.box(.03,1.0,1.05,0x33505c,.2,2.25,0);k.box(.95,.95,.03,0x33505c,-.35,2.25,.58);k.box(.95,.95,.03,0x33505c,-.35,2.25,-.58);
  const a=V(.75,1.3,0),b=V(5.6,8.3,0);k.beam(a,a.clone().lerp(b,.62),.52,.46,y);k.beam(a.clone().lerp(b,.3),b,.36,.32,0xf0b030);k.bar(V(1.3,1.0,.3),a.clone().lerp(b,.45),.07,STEEL);k.bar(V(1.3,1.0,-.3),a.clone().lerp(b,.45),.07,STEEL);k.cyl(.2,.4,0x333333,5.6,8.3,0,Math.PI/2);
  g.add(k.mesh());for(const x of [1.35,-1.4])for(const s of [-1,1]){const w=wheel(.66,.44,y,true);w.position.set(x,.66,s*.85);g.add(w)}
  const load=new T.Group();load.position.set(5.72,8.2,0);const c=new Kit();c.cyl(.018,2.6,0x222222,-.06,-1.3,0);c.cyl(.018,2.6,0x222222,.06,-1.3,0);const cab=c.mesh();load.add(cab);
  const lo=new T.Group(),h=new Kit();h.box(.24,.36,.2,YEL,0,0,0);h.add(new T.TorusGeometry(.13,.035,8,18,4.6),0x333333,0,-.33,0,0,0,2.2);lo.add(h.mesh());const d=digger(RED);d.rotation.z=Math.PI/2-.12;d.position.set(1.15,-1.95,0);lo.add(d);load.add(lo);g.add(load);
  g.userData={load,cab,lo};return g}

function shed(logo){
  const g=new T.Group(),k=new Kit(M.matte),W=27,D=9,H=5.4,blue=0x2f7fb4;
  const wall=(w,x,z,ry=0)=>{const q=new T.Matrix4().makeRotationY(ry);for(const [h,y,c] of [[2,1,blue],[H-2,2+(H-2)/2,CREAM]]){const b=new T.BoxGeometry(w,h,.25).applyMatrix4(q);k.add(b,c,x,y,z)}};
  wall(W,0,-D/2);wall(D,-W/2,0,Math.PI/2);wall(D,W/2,0,Math.PI/2);for(const [w,x] of [[4.4,-11.3],[1,-4.3],[1,3.6],[4.8,11.1]])wall(w,x,D/2);
  k.box(W,.9,.3,CREAM,0,H-.45,D/2);k.box(W,.14,.36,0x8b2b20,0,H-.95,D/2+.02);k.box(W-.4,.06,D-.4,0x6d6661,0,.03,0);
  k.box(W+.1,.1,D+1.5,0x59646b,0,H+.44,.1,.09);for(let i=0;i<54;i++)k.box(.32,.09,D+1.6,i%2?0x7d8a92:0x93a0a8,-W/2+.25+i*(W-.1)/54,H+.55,.1,.09);
  for(let i=0;i<4;i++)k.box(1.1,.8,.06,0x26343d,-12.2+i*1.0*0+(i%2?22.5:0)+(i>1?1.7:0),3.2,D/2+.13);
  for(let i=0;i<16;i++)k.box(rr(.3,1),rr(.2,.7),.02,0xcfc4ac,rr(-13,-9.4)+(i%2?22.4:0),rr(2.2,4),D/2+.135);
  // pallets and steel stock inside
  for(let i=0;i<9;i++)k.box(1.6,.13,1.2,0xa9834f,-10+i%2*.05,.12+i*.2,1.4);for(let i=0;i<12;i++)k.cyl(.06,5,0x8a5b46,7+i%4*.14,.12+(i/4|0)*.13,-3,0,0,Math.PI/2);
  g.add(k.mesh());const s=new T.Mesh(new T.BoxGeometry(17,2.5,.18),[0,0,0,0,1,0].map(q=>q?new T.MeshStandardMaterial({map:TX.sign,roughness:.5,emissive:0xffffff,emissiveMap:TX.sign,emissiveIntensity:.12}):new T.MeshStandardMaterial({color:0x7c0f0b})));s.position.set(0,H+1.35,D/2+.35);s.castShadow=true;g.add(s);g.userData.sign=s;
  if(logo){const l=new T.Mesh(new T.CircleGeometry(1.02,48),new T.MeshStandardMaterial({map:logo,roughness:.6}));l.position.set(-6.9,H+1.35,D/2+.46);g.add(l)}
  return g}

export async function start(el,opt={}){
  const wrap=el.querySelector('canvas').parentElement,canvas=el.querySelector('canvas'),small=Math.min(innerWidth,screen.width)<760,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  try{await Promise.race([Promise.all([document.fonts.load(`800 40px "Barlow Condensed"`)]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  textures();
  const ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.shot});
  ren.setPixelRatio(Math.min(devicePixelRatio,small?1.6:1.75));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.2,520);sc.fog=new T.Fog(0xdfe3dc,70,300);
  const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  const logo=await new Promise(r=>new T.TextureLoader().load(opt.logo||'media/logo.png',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;r(t)},undefined,()=>r(null)));
  // sky
  const su={top:{value:new T.Color()},mid:{value:new T.Color()},sun:{value:new T.Color()},dir:{value:V(0,1,0)}};
  sc.add(new T.Mesh(new T.SphereGeometry(460,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:su,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform vec3 top,mid,sun,dir;
    float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(mid,top,pow(smoothstep(0.,.55,y),.7));float s=max(dot(d,dir),0.);c+=sun*(pow(s,700.)*3.+pow(s,24.)*.28+pow(s,5.)*.16);
    vec2 q=d.xz/(d.y+.18)*1.3;float k=n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.14+n(q*8.7)*.08;c=mix(c,mix(vec3(1.),sun,.25),smoothstep(.5,.8,k)*smoothstep(.03,.25,d.y)*.6);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`})));
  const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x7a5a3a,1);sun.castShadow=true;sun.shadow.mapSize.set(small?1536:2560,small?1536:2560);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sc.add(sun,sun.target,hemi);
  const PAL=[{top:0x1f74c9,mid:0xc4e2f4,sun:0xffe9c0,l:0xfff0d6,li:3.1,h:1.0,d:V(-.5,.72,.62),env:.42,ex:.92},{top:0x35406f,mid:0xf3a565,sun:0xff9440,l:0xffa45c,li:2.7,h:.55,d:V(-.86,.24,.42),env:.26,ex:.95}];
  let eve=0,eveT=0;const lampM=new T.MeshStandardMaterial({color:0xfff2cf,emissive:0xffc46a,emissiveIntensity:0});const lamps=[];
  const sky=()=>{const a=PAL[0],b=PAL[1],c=(x,y)=>new T.Color(x).lerp(new T.Color(y),eve),n=(x,y)=>x+(y-x)*eve;su.top.value=c(a.top,b.top);su.mid.value=c(a.mid,b.mid);su.sun.value=c(a.sun,b.sun);su.dir.value.copy(a.d).lerp(b.d,eve).normalize();sun.color=c(a.l,b.l);sun.intensity=n(a.li,b.li);hemi.intensity=n(a.h,b.h);hemi.color=c(0xdfeaf5,0xb59ab8);sc.fog.color=c(0xc9dde4,0xd99a6c);sc.environmentIntensity=n(a.env,b.env);ren.toneMappingExposure=n(a.ex,b.ex);lampM.emissiveIntensity=eve*4;lamps.forEach(l=>l.intensity=eve*l.userData.i)};

  // ground
  const flat=(w,d,m,x,y,z)=>{const q=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m);q.position.set(x,y,z);q.receiveShadow=true;sc.add(q);return q};
  const grass=noiseTex('#6f8f45',['#5c7d38','#88a350','#a3a860','#4f6f30'],2600,60);flat(700,700,new T.MeshStandardMaterial({map:grass,roughness:1}),0,-.05,0);
  const pc=[0x86a645,0x6b9a3c,0xb9a45a,0x9a7a50,0x7fa84a,0xc3b063];for(let i=0;i<70;i++){const a=R()*TAU,r=rr(58,200),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<48&&Math.abs(z)<38)continue;const p=flat(rr(18,46),rr(12,30),new T.MeshStandardMaterial({color:pc[i%6],roughness:1}),x,-.04+i*.0007,z);p.rotation.y=rr(-.12,.12)}
  const br=brickTex();br.repeat.set(17,6);flat(54,17,new T.MeshStandardMaterial({map:br,roughness:.95}),0,.012,-9.5);
  const dirt=noiseTex('#b3966f',['#9c7f5a','#c4a981','#8c7250','#d0b88f'],2400,1);dirt.repeat.set(30,1.2);flat(260,6.4,new T.MeshStandardMaterial({map:dirt,roughness:1}),0,.02,2.6);
  const soilC=noiseTex('#8b5f43',['#74492f','#9c7050','#6b4229','#a67b59'],3000,1);soilC.repeat.set(9,5);
  const soilD=noiseTex('#b0906a',['#957650','#c2a37c','#8a6c48','#cbb08a'],3000,1);soilD.repeat.set(9,5);

  // fields: lanes that are planted / dug as the tractor passes
  const L=34,LW=2.2,NL=6,ORDER=[0,3,1,4,2,5];
  function field(cx,cz,base){
    flat(L+14,NL*LW+8,new T.MeshStandardMaterial({map:base,roughness:1}),cx,.03,cz);
    const seg=[];let dir=1;ORDER.forEach((l,i)=>{const z=cz+(l-(NL-1)/2)*LW;seg.push({t:'l',len:L+4,l,z,dir});if(i<NL-1){const z2=cz+(ORDER[i+1]-(NL-1)/2)*LW;seg.push({t:'a',len:Math.PI*Math.abs(z2-z)/2,z,z2,dir})}dir*=-1});
    const tot=seg.reduce((a,s)=>a+s.len,0);
    return{cx,cz,seg,tot,at(d){for(const s of seg){if(d<=s.len){if(s.t==='l')return{x:cx+s.dir*(-(L+4)/2+d),z:s.z,a:s.dir>0?0:Math.PI,s,u:d/s.len};
      const r=Math.abs(s.z2-s.z)/2,sg=Math.sign(s.z2-s.z),f=d/r,mz=(s.z+s.z2)/2;const x=cx+s.dir*((L+4)/2+Math.sin(f)*r),z=mz-sg*Math.cos(f)*r;return{x,z,a:s.dir>0?-sg*f:Math.PI+sg*f,s,u:d/s.len,turn:1}}d-=s.len}return this.at(tot-.001)}}}
  const ridge=(n,h,tex,rough)=>{const g=new T.PlaneGeometry(1,LW,90,44).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),x=p.getX(i),q=(z/LW+.5)*n%1,b=Math.pow(Math.max(0,Math.sin(Math.min(q,1)*Math.PI)),.55);const edge=Math.min(1,(.5-Math.abs(x))*40);p.setY(i,(b*h+rr(-rough,rough))*Math.max(0,edge)*(Math.abs(z)>LW/2-.001?0:1));p.setX(i,x+.5)}g.computeVertexNormals();return new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:1}))};
  // reveal between two x values by scaling a unit-length strip
  const span=(m,a,b)=>{const lo=Math.min(a,b),w=Math.max(.001,Math.abs(b-a));m.position.x=lo;m.scale.x=w;m.visible=w>.05};
  const FA=field(-23.5,17,soilC),FB=field(23.5,17,soilD);
  const rt=soilC.clone();rt.repeat.set(8,1);const rd=soilD.clone();rd.repeat.set(8,1);
  const ridA=[],ridB=[],cropB=[],potB=[],o=new T.Object3D();
  for(let l=0;l<NL;l++){
    let m=ridge(2,.36,rt,.018);m.position.set(0,.03,FA.cz+(l-2.5)*LW);m.castShadow=m.receiveShadow=true;sc.add(m);ridA.push(m);
    m=ridge(2,.2,rd,.03);m.position.set(0,.03,FB.cz+(l-2.5)*LW);m.receiveShadow=true;sc.add(m);ridB.push(m);
    const n=small?420:760,pi=new T.InstancedMesh(new T.SphereGeometry(.075,7,5),new T.MeshStandardMaterial({roughness:.85}),n),xs=[...Array(n)].map(()=>R()).sort((a,b)=>a-b);
    const pcol=[0xe2be78,0xd3a761,0xc79650,0xeccb8c];xs.forEach((u,i)=>{const x=(u-.5)*L;o.position.set(FB.cx+x,.075,FB.cz+(l-2.5)*LW+(R()+R()+R()-1.5)*.95);o.rotation.set(R()*6,R()*6,0);const s=rr(.7,1.35);o.scale.set(s*1.25,s,s);o.updateMatrix();pi.setMatrixAt(i,o.matrix);pi.setColorAt(i,new T.Color(pcol[i%4]))});pi.castShadow=!small;pi.receiveShadow=true;pi.userData={n,f:pi.instanceMatrix.array.slice()};sc.add(pi);potB.push(pi);
    const cn=small?130:220,ci=new T.InstancedMesh(new T.ConeGeometry(.17,.2,5),new T.MeshStandardMaterial({roughness:1,flatShading:true}),cn),cx=[...Array(cn)].map(()=>R()).sort((a,b)=>a-b);cx.forEach((u,i)=>{o.position.set(FB.cx+(u-.5)*L,.27,FB.cz+(l-2.5)*LW+(i%2?.55:-.55)+rr(-.1,.1));o.rotation.set(rr(-.4,.4),R()*6,rr(-.4,.4));const s=rr(.7,1.4);o.scale.set(s*1.2,s*.8,s*1.2);o.updateMatrix();ci.setMatrixAt(i,o.matrix);ci.setColorAt(i,new T.Color([0x8f9a45,0xa79a4c,0x6f8a3a,0xb7a35a][i%4]))});ci.userData={n:cn,f:ci.instanceMatrix.array.slice()};ci.castShadow=true;sc.add(ci);cropB.push(ci)}
  // show a slice of an x-sorted instanced strip
  const slice=(m,a,b)=>{const n=m.userData.n,i=clamp(Math.floor(a*n),0,n),j=clamp(Math.floor(b*n),0,n);if(m.userData.i===i&&m.userData.j===j)return;m.userData.i=i;m.userData.j=j;m.count=Math.max(0,j-i);m.visible=m.count>0;if(m.count){m.instanceMatrix.array.set(m.userData.f.subarray(i*16,j*16));m.instanceMatrix.needsUpdate=true}};
  for(const m of [...potB,...cropB])m.frustumCulled=false;

  // machines at work
  const rigA=new T.Group(),tA=tractor(0x2c8a3a,0xf0c020,0xf0c020,0xf0c020),pA=planter();pA.position.x=-2.75;rigA.add(tA,pA);sc.add(rigA);
  const rigB=new T.Group(),tB=tractor(0x9aa1a8,0x5a2420,0xd8d8d8,0xb02018),dB=digger(RED,true);dB.position.x=-3.45;rigB.add(tB,dB);sc.add(rigB);
  const rigC=new T.Group(),tC=tractor(0xb51d1a,0x1f8a5a,0xe6e6e6,0xffffff),tr=new Kit();tr.box(3.6,.1,1.9,0x5b4630,0,.95,0);for(const s of [-1,1])tr.box(3.6,.62,.07,0x2f6fb0,0,1.3,s*.95);tr.box(.07,.62,1.9,0x2f6fb0,1.8,1.3,0);tr.box(.07,.62,1.9,0x2f6fb0,-1.8,1.3,0);tr.bar(V(1.8,.8,0),V(3.2,.6,0),.05,0x222222);
  for(let i=0;i<26;i++)tr.add(new T.SphereGeometry(.36,9,7).scale(1.15,.72,.85),[0xd8c39a,0xcdb386,0xe2d1ad][i%3],rr(-1.4,1.4),1.45+(i>14?.4:0),rr(-.6,.6)*(i>14?.6:1),0,R()*3,0);
  const trl=new T.Group();trl.add(tr.mesh());const tw=[];for(const s of [-1,1]){const w=wheel(.5,.26,0xd8d8d8,false);w.position.set(-.4,.5,s*.85);trl.add(w);tw.push(w)}trl.position.x=-4.7;rigC.add(tC,trl);sc.add(rigC);

  // workshop and yard
  const sh=shed(logo);sh.position.set(-3,0,-23);sc.add(sh);
  const side=new Kit(M.matte);side.box(8,5,7,0xd98c74,-23,2.5,-22.5);side.box(8.4,.25,7.4,0xc27660,-23,5.1,-22.5);side.box(1.3,2.4,.1,0x7fa3a6,-21.6,1.2,-18.97);side.box(1.2,.9,.1,0x2b3a44,-24.6,3,-18.97);
  for(const [a,b] of [[-28,-18.1],[18,28]]){const w=b-a,x=(a+b)/2;side.box(w,1.35,.2,0xa9543a,x,.67,-1.15);side.box(w+.1,.1,.32,CREAM,x,1.4,-1.15);for(let y=.17;y<1.3;y+=.17)side.box(w,.018,.21,0xc98a70,x,y,-1.15);for(let i=0;i<=3;i++){side.box(.42,1.7,.42,0x9c4a32,a+w*i/3,.85,-1.15);side.box(.52,.1,.52,CREAM,a+w*i/3,1.74,-1.15)}}
  for(const [x,z,n] of [[-17.6,-17,11],[-17.4,-15.4,8],[13.3,-20.5,12]])for(let i=0;i<n;i++)side.box(1.35+rr(-.04,.04),.12,1.15,i%3?0xb28d57:0x96713f,x,.1+i*.19,z);sc.add(side.mesh());
  const put=(m,x,z,a)=>{m.position.set(x,0,z);m.rotation.y=a;sc.add(m);return m};
  put(digger(RED),-13.4,-9.2,-.55);put(digger(RED),-9.4,-11.4,-.55);put(digger(GREEN),-8.7,-6.8,-.35);put(digger(0x1c5fb4),-13.2,-5.2,-.35);
  put(planter(0xf1ede2,TX.hopw),-2.2,-9.6,1.95);put(planter(RED),2.6,-10.6,1.9);
  put(digger(RED),-7,-21.6,-1.3);put(digger(0xd31a14),0,-22,-1.8);
  const pe=[[0xb5741f,0x2b3550,'work',-6.6,-8.4,2.6],[0xe9e6df,0x23262e,'stand',-11.2,-6.6,.5],[0x3a6ea5,0x3a3028,'work',-6.6,-19.3,1.9,YEL],[0xf0eee8,0x2a2f3a,'stand',30.5,8.6,-1.8],[0xe7b23a,0x33363f,'stand',13.2,-6.6,-.3,YEL],[0x8a2f28,0x2a2f3a,'stand',-.2,-7.2,1.5]];
  for(const [s,p,q,x,z,a,c] of pe){const m=person(s,p,q,c);put(m,x,z,a)}
  // pickers behind the digger
  for(const [x,z] of [[16,25.4],[33,25.2],[11,8.7]]){const m=person(0xf2efe8,0x2f3b4d,'work');put(m,x,z,rr(0,6));m.rotation.z=-.0}
  const tk=truck();put(tk,20.5,-8.6,0);for(const x of [-.9,-.0])0;const l1=digger(RED);l1.rotation.z=Math.PI/2-.1;l1.position.set(20.9,2.45,-8.6);sc.add(l1);const l2=digger(RED);l2.rotation.z=Math.PI/2-.1;l2.position.set(19.5,2.45,-8.6);sc.add(l2);
  const cr=crane();put(cr,11.6,-8.6,0);
  // gate
  const gk=new Kit(M.matte);for(const x of [-17.6,-10.4]){gk.box(.7,4.2,.7,0xb35f43,x,2.1,-1.1);gk.box(.9,.2,.9,CREAM,x,4.3,-1.1)}gk.box(7.9,1.15,.22,0x123f70,-14,4.55,-1.1);sc.add(gk.mesh());for(const s of [1,-1])sc.add(decal(TX.gate,7.7,1.05,-14,4.55,-1.1+s*.125,s>0?0:Math.PI));

  // trees, sugarcane, village, poles
  const tree=(s,c1,c2)=>{const k=new Kit(M.leaf),N=s>1?17:8;k.cyl(.2,2.4,0x6b4a30,0,1.2,0,0,0,0,.12,7);for(let i=0;i<N;i++){const a=i*2.4,g=new T.IcosahedronGeometry(s>1?rr(.6,.95):rr(.9,1.35),s>1?2:1);const p=g.attributes.position;for(let j=0;j<p.count;j++){const q=1+Math.sin(p.getX(j)*7+p.getY(j)*5+p.getZ(j)*6)*.1;p.setXYZ(j,p.getX(j)*q,p.getY(j)*q*.86,p.getZ(j)*q)}const yy=s>1?2.5+i/N*2.3:i?rr(2.6,3.7):4.2,rd=s>1?1.45*Math.sin(.5+i/N*2.5):i?1.05:0;k.add(g,new T.Color(c1).lerp(new T.Color(c2),(yy-2.4)/2.4).getHex(),Math.cos(a)*rd,yy,Math.sin(a)*rd)}const m=mergeGeometries(k.g);m.computeVertexNormals();return m};
  const inst=(g,m,list,sh=true)=>{const q=new T.InstancedMesh(g,m,list.length);list.forEach((p,i)=>{o.position.set(p[0],0,p[1]);o.rotation.set(0,p[2]??R()*6,0);o.scale.setScalar(p[3]??rr(.8,1.4));o.updateMatrix();q.setMatrixAt(i,o.matrix)});q.castShadow=sh;q.receiveShadow=sh;sc.add(q);return q};
  const near=[[-29,-14],[-30.5,-5],[-28,-27],[13,-28],[18,-26],[24,-24],[29,-20],[31,-12],[31,-3],[-46,4],[-46,26],[-1.2,8.4],[-48,31],[47,5],[46,28],[-38,-9],[40,-12]];
  inst(tree(2,0x3f6d2b,0x82ab48),M.leaf,near.filter((_,i)=>i%2));inst(tree(2,0x2f5f2c,0x669a42),M.leaf,near.filter((_,i)=>!(i%2)));
  const far=[];for(let i=0;i<(small?150:280);i++){const a=R()*TAU,r=rr(75,230);far.push([Math.cos(a)*r,Math.sin(a)*r-10,R()*6,rr(1,2.2)])}inst(tree(1,0x55793f,0x6d8f4c),M.leaf,far,false);
  const vk=new Kit(M.matte);for(let i=0;i<110;i++){const a=rr(-2.75,-.4),r=rr(120,190),h=rr(3,10);vk.box(rr(4,10),h,rr(4,9),[0xe8ddcb,0xd8b79c,0xefe9df,0xc99a80,0xdcd3c4][i%5],Math.cos(a)*r,h/2,Math.sin(a)*r,0,R())}sc.add(vk.mesh(false));
  const tU={value:0},caneM=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});caneM.onBeforeCompile=s=>{s.uniforms.uT=tU;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float w=instanceMatrix[3][0]*.35+instanceMatrix[3][2]*.5;float b=position.y*position.y*.018;transformed.x+=sin(uT*1.6+w)*b;transformed.z+=cos(uT*1.2+w)*b*.7;')};
  const ck=new Kit();ck.cyl(.035,2.3,0x9aa04e,0,1.15,0,0,0,0,.03,5);for(let i=0;i<7;i++){const a=i*2.4,g=new T.PlaneGeometry(.09,1.5,1,5),p=g.attributes.position;for(let j=0;j<p.count;j++){const u=(p.getY(j)+.75)/1.5;p.setXYZ(j,p.getX(j)*(1-u*.8),u*1.1-u*u*.55,u*u*.75+u*.12)}g.computeVertexNormals();ck.add(g,i%2?0x7da33c:0x94b34a,0,1.3+i*.13,0,0,a,0)}
  const cane=[];for(let i=0;i<(small?700:1500);i++){const q=i%5;cane.push(q<3?[rr(-46,-3),rr(29.5,34)]:[rr(-49,-44.5),rr(8,33)])}inst(mergeGeometries(ck.g),caneM,cane.map(p=>[p[0],p[1],R()*6,rr(.85,1.25)]),!small);
  const wh=new Kit();for(let i=0;i<4;i++)wh.add(new T.ConeGeometry(.035,.6,4),0x74a843,rr(-.12,.12),.3,rr(-.12,.12),rr(-.2,.2),0,rr(-.2,.2));const wm=[];for(let i=0;i<(small?900:2000);i++)wm.push([rr(3,46),rr(29.5,40),R()*6,rr(.8,1.3)]);inst(mergeGeometries(wh.g),caneM,wm,false);
  const pk=new Kit(M.matte);for(let x=-60;x<=60;x+=20){pk.cyl(.11,7,0x9a958c,x,3.5,-31,0,0,0,.08,8);pk.box(.1,.1,1.5,0x6b665e,x,6.6,-31);if(x<60)for(const z of [-31.6,-31,-30.4])pk.tube([V(x,6.7,z),V(x+10,6.15,z),V(x+20,6.7,z)],.014,0x222222,10)}sc.add(pk.mesh());
  for(const [x,z] of [[-12,-17.9],[-3,-17.9],[7,-17.9]]){const b=new T.Mesh(new T.SphereGeometry(.16,10,8),lampM);b.position.set(x,4.2,z);sc.add(b);const l=new T.PointLight(0xffb866,0,17,1.7);l.userData.i=42;l.position.set(x,4,z+.6);sc.add(l);lamps.push(l)}
  // birds
  const birds=[];for(let i=0;i<7;i++){const g=new T.Group(),mt=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),w=[1,-1].map(s=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([0,0,-.14,0,0,.16,0,.02,s*.0+0,0,0,-.14,0,0,.16,-.12,.0,s*.8],3));const m=new T.Mesh(q,mt);g.add(m);return m});const b=new T.Mesh(new T.SphereGeometry(.09,8,6).scale(2.2,1,1),mt);g.add(b);g.userData={w,p:i*.9,y:rr(9,15),k:rr(-3,3)};sc.add(g);birds.push(g)}

  // dust and welding sparks
  const dot=cv(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
  function puff(n,c,size,op){const g=new T.BufferGeometry(),p=new Float32Array(n*3).fill(-99),a=[];for(let i=0;i<n;i++)a.push({t:R(),v:V(0,0,0)});g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(g,new T.PointsMaterial({map:dot,color:c,size,transparent:true,opacity:op,depthWrite:false}));m.frustumCulled=false;sc.add(m);return{m,p,a,n}}
  const dA=puff(50,0xc09a76,1.5,.2),dU=puff(80,0xd8bd95,1.7,.24),sp=puff(60,0xffd070,.09,1);sp.m.material.blending=T.AdditiveBlending;sp.m.material.color.setRGB(4,2.4,.8);
  const emit=(q,dt,src,life,vy,spr,on,gr=0)=>{q.a.forEach((s,i)=>{s.t+=dt/life;if(s.t>=1){s.t%=1;if(on){q.p[i*3]=src.x+rr(-spr,spr);q.p[i*3+1]=src.y;q.p[i*3+2]=src.z+rr(-spr,spr);s.v.set(rr(-1,1)*.5,rr(.3,1)*vy,rr(-1,1)*.5);if(gr)s.v.set(rr(-2,2),rr(.5,3),rr(-1,3))}else q.p[i*3+1]=-99}s.v.y-=gr*dt;q.p[i*3]+=s.v.x*dt;q.p[i*3+1]+=s.v.y*dt;q.p[i*3+2]+=s.v.z*dt});q.m.geometry.attributes.position.needsUpdate=true};
  const arc=new T.PointLight(0x9fd0ff,0,12,1.6);arc.position.set(-6.2,1.3,-19.9);sc.add(arc);

  // cameras
  const wide=()=>cam.aspect<.9;
  const VIEWS={
    all:()=>wide()?{p:V(0,34,74),t:V(2,-3,-2)}:{p:V(-8,17,50),t:V(0,2.2,-2)},
    planting:()=>({f:rigA,o:V(-9.2,3.6,wide()?8.5:6.2),l:V(-1.8,1.1,0)}),
    digging:()=>({f:rigB,o:V(-9.4,3.9,wide()?8:5.6),l:V(-2.6,.8,0)}),
    workshop:()=>wide()?{p:V(-8,6.4,9.5),t:V(-7,2.3,-13)}:{p:V(-3.4,3.7,1.6),t:V(-6.8,2.1,-13)},
    dispatch:()=>wide()?{p:V(12,6.5,13),t:V(16.4,3.6,-8.6)}:{p:V(8.8,4.4,6.4),t:V(16.6,3.7,-8.6)}};
  const ctl=new OrbitControls(cam,canvas);ctl.enableDamping=true;ctl.enablePan=false;ctl.enableZoom=false;ctl.maxPolarAngle=1.5;ctl.minDistance=4;ctl.maxDistance=95;ctl.rotateSpeed=.6;canvas.style.touchAction='pan-y';
  let view='all',fly=null,hold=0;const off=V(0,0,0),lastT=V(0,0,0);
  const goal=()=>{const v=VIEWS[view]();if(!v.f)return v;const q=v.f.quaternion;return{p:v.o.clone().applyQuaternion(q).add(v.f.position),t:v.l.clone().applyQuaternion(q).add(v.f.position)}};
  function go(n,now){view=n;const g=goal();if(now){cam.position.copy(g.p);ctl.target.copy(g.t);fly=null}else fly={k:0,p:cam.position.clone(),t:ctl.target.clone()};lastT.copy(g.t);opt.onview&&opt.onview(n)}
  ctl.addEventListener('start',()=>{hold=1;fly=null;opt.ontouch&&opt.ontouch()});

  const size=()=>{const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=cam.aspect<.9?50:42;cam.updateProjectionMatrix()};
  new ResizeObserver(size).observe(wrap);size();

  let dTA=FA.tot*.47,dTB=FB.tot*.40,cx=-40,time=0;
  function work(F,rig,d,imp,lanes){const q=F.at(d);rig.position.set(q.x,.03,q.z);rig.rotation.y=q.a;let done=true;const cur=F.seg.indexOf(q.s);
    F.seg.forEach((s,i)=>{if(s.t!=='l')return;const a=F.cx-s.dir*L/2;if(i<cur)lanes(s.l,a,F.cx+s.dir*L/2,s.dir);else if(i>cur)lanes(s.l,a,a,s.dir);else{const c=x=>clamp(x,F.cx-L/2,F.cx+L/2);lanes(s.l,a,c(q.x-s.dir*imp),s.dir,c(q.x-s.dir*1.9))}});return q}
  const spin=(ws,v,dt)=>ws.forEach(w=>w.rotation.z-=v*dt/w.userData.r);
  function step(dt){
    time+=dt;tU.value=time;
    const vA=1.9,vB=1.7;dTA+=vA*dt;dTB+=vB*dt;if(dTA>FA.tot)dTA=0;if(dTB>FB.tot)dTB=0;
    const a=work(FA,rigA,dTA,3.3,(l,x0,x1)=>span(ridA[l],x0,x1)),b=work(FB,rigB,dTB,4.4,(l,x0,x1,dir,xf=x1)=>{const uf=(xf-FB.cx)/L+.5,u0=(x0-FB.cx)/L+.5,u1=(x1-FB.cx)/L+.5;slice(potB[l],Math.min(u0,u1),Math.max(u0,u1));const e=dir>0?1:0;slice(cropB[l],Math.min(uf,e),Math.max(uf,e));span(ridB[l],xf,FB.cx+dir*L/2)});
    pA.position.y+=((a.turn?.42:0)-pA.position.y)*Math.min(1,dt*3);dB.position.y+=((b.turn?.42:0)-dB.position.y)*Math.min(1,dt*3);
    spin(tA.userData.w,vA,dt);spin(pA.userData.w,vA,dt);spin(tB.userData.w,vB,dt);dB.userData.rods(RODS-(time*9)%RODS);dB.userData.pot(b.turn?0:time);
    rigA.position.y=.03+Math.sin(time*7)*.012;rigB.position.y=.03+Math.sin(time*8)*.012;
    emit(dA,dt,pA.localToWorld(V(-.9,.25,0)),2.2,.7,.8,!a.turn);emit(dU,dt,dB.localToWorld(V(-1.3,.3,0)),2.6,.8,.8,!b.turn);
    cx+=3.2*dt;if(cx>75)cx=-75;rigC.position.set(cx,.03,2.4);spin([...tC.userData.w,...tw],3.2,dt);
    const c=cr.userData,s=(Math.sin(time*.42)+1)/2,len=.75+s*1.9;c.cab.scale.y=len/2.6;c.lo.position.y=-len;c.load.rotation.x=Math.sin(time*.9)*.035;c.load.rotation.z=Math.sin(time*.7)*.02;
    const weld=(time%5)<3;arc.intensity=weld?rr(15,70):0;emit(sp,dt,V(-6.2,1.1,-20),.7,1,.05,weld,6);
    birds.forEach((g,i)=>{const q=time*.09+g.userData.p*.12,r=34+g.userData.k;g.position.set(Math.cos(q)*r,g.userData.y+Math.sin(time*.6+i),Math.sin(q)*r*.7+4);g.rotation.y=-q-Math.PI/2;const f=Math.sin(time*7+i*2)*.55;g.userData.w[0].rotation.x=-f;g.userData.w[1].rotation.x=f})}
  function camera(dt){
    const g=goal();
    if(fly){fly.k=Math.min(1,fly.k+dt/2.4);const e=ease(fly.k);cam.position.lerpVectors(fly.p,g.p,e);cam.position.y+=Math.sin(e*Math.PI)*Math.min(9,fly.p.distanceTo(g.p)*.12);ctl.target.lerpVectors(fly.t,g.t,e);if(fly.k>=1)fly=null}
    else{off.copy(g.t).sub(lastT);cam.position.add(off);ctl.target.add(off);if(!hold&&!calm&&!opt.still){const a=dt*(view==='all'?.022:.045)*Math.sin(time*.1+.4),p=cam.position.clone().sub(ctl.target).applyAxisAngle(V(0,1,0),a);cam.position.copy(ctl.target).add(p)}}
    lastT.copy(g.t);ctl.update();cam.position.y=Math.max(.7,cam.position.y);
    const D=cam.position.distanceTo(ctl.target),S=clamp(D*1.05,14,52),c=ctl.target;sun.target.position.set(Math.round(c.x*2)/2,0,Math.round(c.z*2)/2);sun.position.copy(su.dir.value).multiplyScalar(90).add(sun.target.position);const k=sun.shadow.camera;if(Math.abs(k.right-S)>1.5){k.left=-S;k.right=S;k.top=S;k.bottom=-S;k.near=5;k.far=190;k.updateProjectionMatrix()}
    if(Math.abs(eveT-eve)>.001){eve+=clamp(eveT-eve,-dt*.6,dt*.6);sky()}}
  // floating labels
  const TAG=[['planting',rigA,V(-2.4,3.2,0)],['digging',rigB,V(-3.2,2.6,0)],['workshop',null,V(-3,8.9,-18)],['dispatch',null,V(18,7.4,-8.6)]].map(q=>({n:q[0],o:q[1],v:q[2],el:el.querySelector(`[data-tag="${q[0]}"]`)}));
  function tags(){const w=wrap.clientWidth,h=wrap.clientHeight;for(const t of TAG){if(!t.el)continue;const p=t.v.clone();if(t.o)p.applyQuaternion(t.o.quaternion).add(t.o.position);p.project(cam);const on=view==='all'&&!fly&&p.z<1&&Math.abs(p.x)<.96&&p.y<.96&&p.y>(wide()?-.3:-.8);t.el.classList.toggle('on',on);t.el.style.transform=`translate(-50%,-100%) translate(${(p.x*.5+.5)*w}px,${(-p.y*.5+.5)*h}px)`}}
  sky();step(.016);go(opt.view||'all',true);
  let run=true,last=0,raf=0,slow=0,fr=0;
  let fn=0;const draw=()=>{if(small){ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=fn++%2===0}ren.render(sc,cam)};
  const loop=t=>{raf=0;if(!run)return;const dt=Math.min(.05,(t-last)/1000||.016);if(last){slow+=t-last;if(++fr===90){if(slow/fr>38&&ren.getPixelRatio()>1)ren.setPixelRatio(Math.max(1,ren.getPixelRatio()*.75)),size();slow=fr=0}}last=t;step(dt);camera(dt);draw();tags();raf=requestAnimationFrame(loop)};
  if(!opt.still)raf=requestAnimationFrame(loop);
  return{go:n=>{hold=0;go(n)},evening(v){eveT=v?1:0},zoom(v){ctl.enableZoom=v;canvas.style.touchAction=v?'none':'pan-y'},run(v){run=v;if(v&&!raf&&!opt.still){last=0;raf=requestAnimationFrame(loop)}},
    shot(n,e,secs=0){for(let i=0;i<secs*20;i++)step(.05);eve=eveT=e?1:0;sky();go(n,true);camera(.001);draw();tags();return ren.info.render}}
}
