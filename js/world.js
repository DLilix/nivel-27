import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { discoveries } from "./messages.js";

const GOLD = 0xd5b36b;
const PALE = 0xb9c7d5;
const NAVY = 0x0b1b2b;
const sceneHost = document.querySelector("#scene");
let renderer, scene, camera, controls, raycaster, pointer, clock;
let markers = [], markerMeshes = [], starField, starMaterial, animationFrame, initialized = false;
let pointerStart = null;
let onDiscover = () => {};
let onAllDiscovered = () => {};
let discovered = new Set();

const mat = (color, roughness=.7, metalness=.15) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const goldMat = new THREE.MeshStandardMaterial({color:GOLD, emissive:0x6b4d1b, emissiveIntensity:.45, metalness:.7, roughness:.35});
const lineMat = new THREE.LineBasicMaterial({color:GOLD, transparent:true, opacity:.5});

function box(parent, w,h,d, material, x,y,z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function line(parent, points, material=lineMat) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
  const obj = new THREE.Line(geometry,material); parent.add(obj); return obj;
}
function addMarker(index, position) {
  const group = new THREE.Group(); group.position.set(...position); scene.add(group);
  // A larger, clearly visible beacon with a generous invisible hit area.
  const outer = new THREE.Mesh(new THREE.TorusGeometry(.48,.022,10,56),goldMat);
  outer.rotation.x=Math.PI/2; group.add(outer);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(.27,.012,8,48),new THREE.MeshBasicMaterial({color:0xffdfa0,transparent:true,opacity:.8}));
  inner.rotation.x=Math.PI/2; group.add(inner);
  const core = new THREE.Mesh(new THREE.SphereGeometry(.14,20,16),new THREE.MeshBasicMaterial({color:0xffe4a8})); group.add(core);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.72,8),new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:.72})); stem.position.y=-.42; group.add(stem);
  const halo = new THREE.PointLight(GOLD,1.8,4); halo.position.y=.2; group.add(halo);
  const hitArea = new THREE.Mesh(new THREE.SphereGeometry(.78,12,10),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  hitArea.userData.isHitArea=true; group.add(hitArea);
  group.userData.discoveryIndex=index; markers.push(group); markerMeshes.push(hitArea,outer,inner,core);
}
function addStarField() {
  // Sparse architectural night sky: concentrated above and behind the model.
  const positions=[], sizes=[];
  let seed=2027;
  const random=()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; };
  for(let i=0;i<210;i++) {
    const x=(random()-.5)*48;
    const y=5+random()*18;
    const z=-18+random()*34;
    positions.push(x,y,z); sizes.push(.035+random()*.055);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('size',new THREE.Float32BufferAttribute(sizes,1));
  starMaterial=new THREE.PointsMaterial({color:0xe7d4a7,size:.075,transparent:true,opacity:.62,sizeAttenuation:true,depthWrite:false});
  starField=new THREE.Points(geometry,starMaterial); scene.add(starField);
  // A few brighter stars, intentionally sparse so the architecture remains dominant.
  const accents=new THREE.PointLight(0x8da9c7,.25,18); accents.position.set(-9,11,-8);scene.add(accents);
}
function makeArchitecture() {
  const ground = new THREE.Mesh(new THREE.BoxGeometry(17,.35,12),mat(0x17283a)); ground.position.y=-.2; ground.receiveShadow=true; scene.add(ground);
  // Base plinth and restrained site grid
  box(scene,17.25,.12,12.25,mat(0x24364a),0,-.42,0);
  const gridMat = new THREE.LineBasicMaterial({color:0x66809a,transparent:true,opacity:.19});
  for(let x=-8;x<=8;x+=1) line(scene,[[x,-.015,-5.5],[x,-.015,5.5]],gridMat);
  for(let z=-5;z<=5;z+=1) line(scene,[[-8.2,-.015,z],[8.2,-.015,z]],gridMat);

  // Main pavilion: coherent structural grid, slab, columns, beams and glazing
  const pavilion = new THREE.Group(); pavilion.position.set(0,0,-.7); scene.add(pavilion);
  box(pavilion,7.2,.28,4.8,mat(0x263b50),0,.18,0);
  const columnMat=mat(0x8c9cac,.42,.55), beamMat=mat(0x60768a,.45,.55);
  const xs=[-3,0,3], zs=[-1.8,1.8];
  xs.forEach(x=>zs.forEach(z=>box(pavilion,.16,3.15,.16,columnMat,x,1.9,z)));
  // Roof beams align with column grid
  xs.forEach(x=>box(pavilion,.18,.18,4.0,beamMat,x,3.5,0));
  zs.forEach(z=>box(pavilion,6.2,.18,.18,beamMat,0,3.5,z));
  box(pavilion,7.5,.2,5.1,mat(0x354b60,.35,.45),0,3.68,0);
  // Glazed bays: transparent panels between the structural supports
  const glass=new THREE.MeshPhysicalMaterial({color:0x6b9bb3,transparent:true,opacity:.13,roughness:.12,metalness:.2,side:THREE.DoubleSide});
  [-.9,.9].forEach(z=>box(pavilion,5.7,2.8,.025,glass,0,1.95,z));
  // Entrance steps and accessible approach
  box(pavilion,2.4,.13,1.1,mat(0x53687b),0,.1,3.0);
  box(pavilion,3.0,.12,1.1,mat(0x3d5368),0,-.02,4.0);
  // Interior central wall / display plane
  box(pavilion,.12,2.5,2.6,mat(0x40576c),0,1.85,0);

  // Discreet, functional furniture: a work table, chairs and a small lounge.
  // Furniture stays within the glazed pavilion and clear of the main entrance route.
  const wood=mat(0x806b50,.58,.18), upholstery=mat(0x465b70,.82,.05), darkMetal=mat(0x8798a8,.38,.65);
  // Work table on the west bay
  box(pavilion,1.55,.11,.82,wood,-1.55,1.05,-.05);
  [[-2.18,-.34],[-.92,-.34],[-2.18,.24],[-.92,.24]].forEach(([x,z])=>box(pavilion,.055,.82,.055,darkMetal,x,.57,z));
  // Two simple chairs around the table
  [-1.95,-1.15].forEach(x=>{
    box(pavilion,.48,.09,.46,upholstery,x,.62,1.02);
    box(pavilion,.48,.48,.08,upholstery,x,.88,1.2);
    [-.18,.18].forEach(dx=>box(pavilion,.045,.58,.045,darkMetal,x+dx,.31,1.02));
  });
  // Small waiting bench on the east bay
  box(pavilion,1.42,.18,.52,upholstery,1.55,.72,-.55);
  box(pavilion,1.42,.55,.12,upholstery,1.55,1.04,-.78);
  [-.55,.55].forEach(dx=>box(pavilion,.06,.62,.06,darkMetal,1.55+dx,.34,-.55));
  // Low side table and a slim shelf
  box(pavilion,.58,.08,.48,wood,2.55,.72,.72);
  box(pavilion,.06,.68,.06,darkMetal,2.32,.37,.55);
  box(pavilion,.06,.68,.06,darkMetal,2.78,.37,.55);
  box(pavilion,.55,.07,.42,wood,2.55,1.04,-1.18);
  box(pavilion,.07,.98,.07,darkMetal,2.34,.53,-1.18);
  box(pavilion,.07,.98,.07,darkMetal,2.76,.53,-1.18);

  // Secondary volume, lower and offset; clear massing relationship
  const annex=new THREE.Group(); annex.position.set(-5.1,0,-2.2); scene.add(annex);
  box(annex,2.6,.22,3.1,mat(0x34495d),0,.14,0);
  [-.9,.9].forEach(x=>[-1,1].forEach(z=>box(annex,.12,2.1,.12,columnMat,x,1.25,z)));
  box(annex,2.9,.16,3.4,mat(0x40576b),0,2.38,0);
  box(annex,2.45,1.55,.035,glass,0,1.15,0);

  // Landscaped edge and benches, kept outside circulation
  const treeMat=mat(0x203d42), trunkMat=mat(0x8d7657);
  [[5,-3.8], [6.1,-3.5], [5.8,3.6],[-6.7,3.5]].forEach(([x,z])=>{
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.8,8),trunkMat); trunk.position.set(x,.25,z);scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(.48,10,8),treeMat); crown.position.set(x,.85,z); crown.scale.y=1.2;scene.add(crown);
  });
  // Circulation paths connect entrance, annex and viewing deck
  const pathMat=mat(0x53677b,.9,0);
  box(scene,2.0,.08,3.5,pathMat,0,-.005,5.1);
  box(scene,4.2,.08,1.15,pathMat,-3.4,-.005,4.1);
  // Viewing deck with guardrail and supports
  const deck=new THREE.Group();deck.position.set(5.4,0,1.8);scene.add(deck);
  box(deck,3.4,.22,2.7,mat(0x2c4054),0,.35,0);
  [-1.45,1.45].forEach(x=>box(deck,.1,1.0,.1,columnMat,x,.9,-1.1));
  box(deck,3.0,.08,.08,goldMat,0,1.4,-1.1);
  box(deck,.08,.08,2.2,goldMat,-1.45,1.4,0);
  box(deck,.08,.08,2.2,goldMat,1.45,1.4,0);
  // Subtle linear lighting integrated into the paths and roof edge
  const stripMat=new THREE.MeshBasicMaterial({color:GOLD});
  box(scene,5.7,.025,.035,stripMat,0,3.81,-3.05);
  box(scene,2.8,.025,.035,stripMat,5.4,.49,3.15);
  addMarker(0,[0,.75,5.4]);
  addMarker(1,[0,4.15,-.7]);
  addMarker(2,[5.4,2.0,1.8]);
}
function resize() {
  if(!renderer || !camera) return;
  const w=sceneHost.clientWidth,h=sceneHost.clientHeight;
  renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
}
function animate() {
  animationFrame=requestAnimationFrame(animate);
  const t=clock.getElapsedTime();
  markers.forEach((m,i)=>{ if(!discovered.has(i)){m.position.y=(i===1?4.15:i===2?2:.75)+Math.sin(t*1.5+i)*.08;m.rotation.y=t*.35;} });
  if(starMaterial) starMaterial.opacity=.48+Math.sin(t*.7)*.09;
  controls.update(); renderer.render(scene,camera);
}
function pick(event) {
  if(pointerStart && Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>9) { pointerStart=null; return; }
  pointerStart=null;
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(markerMeshes,false);
  if(hits.length){
    let parent=hits[0].object.parent;
    while(parent && parent.userData.discoveryIndex===undefined) parent=parent.parent;
    if(parent) {
      const index=parent.userData.discoveryIndex;
      if(!discovered.has(index)){discovered.add(index);onDiscover(index,discoveries[index]);parent.scale.setScalar(.7);parent.visible=false;if(discovered.size===3)onAllDiscovered();}
    }
  }
}
export function initWorld({discover,onComplete}) {
  onDiscover=discover;onAllDiscovered=onComplete;
  if(initialized){return;}
  initialized=true;
  scene=new THREE.Scene();scene.background=new THREE.Color(NAVY);scene.fog=new THREE.FogExp2(NAVY,.028);
  camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(13,12,16);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;sceneHost.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.2,0);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=11;controls.maxDistance=29;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.35;controls.enablePan=false;controls.autoRotate=true;controls.autoRotateSpeed=.35;
  scene.add(new THREE.HemisphereLight(0x9eb8d0,0x15202b,2.1));
  const key=new THREE.DirectionalLight(0xffdfaa,3.2);key.position.set(8,14,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
  const fill=new THREE.DirectionalLight(0x527aab,1.5);fill.position.set(-8,7,-5);scene.add(fill);
  const ambient=new THREE.AmbientLight(0x8aa2ba,.35);scene.add(ambient);
  makeArchitecture();
  addStarField();
  raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();clock=new THREE.Clock();
  renderer.domElement.addEventListener("pointerdown",event=>{pointerStart={x:event.clientX,y:event.clientY};});
  renderer.domElement.addEventListener("pointerup",pick);
  window.addEventListener("resize",resize);resize();animate();
}
export function resetDiscoveries(){discovered.clear();markers.forEach(m=>m.visible=true);}
export function disposeWorld(){if(animationFrame)cancelAnimationFrame(animationFrame);window.removeEventListener("resize",resize);renderer?.dispose();initialized=false;}
