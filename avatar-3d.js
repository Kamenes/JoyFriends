import * as THREE from './vendor/three/build/three.module.js';
import { OrbitControls } from './vendor/three/examples/jsm/controls/OrbitControls.js';

const canvas = document.querySelector('#scene');
const hint = document.querySelector('#hint');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, .1, 40);
camera.position.set(3.75, 2.15, 4.85);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;
controls.enableZoom = false;
controls.autoRotate = !reducedMotion;
controls.autoRotateSpeed = .55;
controls.minPolarAngle = Math.PI * .34;
controls.maxPolarAngle = Math.PI * .59;
controls.target.set(0, 1.12, 0);
controls.addEventListener('start', () => hint.classList.add('is-hidden'), { once:true });

scene.add(new THREE.HemisphereLight(0xfffdf2, 0x6f9181, 2.65));
const key = new THREE.DirectionalLight(0xfff8db, 3.4);
key.position.set(3.5, 5.5, 4.5);
key.castShadow = true;
scene.add(key);
const rim = new THREE.DirectionalLight(0xc9f3dc, 1.45);
rim.position.set(-4, 2.8, -2.5);
scene.add(rim);

const materials = {
  yellow:new THREE.MeshStandardMaterial({ color:0xf5cc31, roughness:.76 }),
  chest:new THREE.MeshStandardMaterial({ color:0xffe46e, roughness:.82 }),
  black:new THREE.MeshStandardMaterial({ color:0x202720, roughness:.72 }),
  white:new THREE.MeshStandardMaterial({ color:0xfffcdf, roughness:.86 }),
  beak:new THREE.MeshStandardMaterial({ color:0xe4a96d, roughness:.66 }),
  eye:new THREE.MeshStandardMaterial({ color:0x090b09, roughness:.38 }),
  feet:new THREE.MeshStandardMaterial({ color:0xa98273, roughness:.82 }),
  perch:new THREE.MeshStandardMaterial({ color:0x76563d, roughness:.92 }),
};

const bird = new THREE.Group();
bird.rotation.y = -.26;
scene.add(bird);

function mesh(geometry, material, position, scale=[1,1,1], rotation=[0,0,0]) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  item.scale.set(...scale);
  item.rotation.set(...rotation);
  item.castShadow = true;
  item.receiveShadow = true;
  bird.add(item);
  return item;
}

const sphere = new THREE.SphereGeometry(1, 48, 32);
mesh(sphere, materials.yellow, [0,1.12,0], [.68,.88,.61]);
mesh(sphere, materials.chest, [.3,1.19,.34], [.47,.68,.34], [0,0,-.11]);
mesh(sphere, materials.yellow, [.12,1.84,0], [.52,.51,.49]);
mesh(sphere, materials.black, [.05,2.18,0], [.45,.24,.46], [0,0,.05]);

const beak = mesh(new THREE.ConeGeometry(.13,.4,5), materials.beak, [.68,1.84,0], [1,1,1], [0,0,-Math.PI/2]);
beak.rotation.x = Math.PI / 2;
beak.rotation.z = -Math.PI / 2;

[-1,1].forEach((side) => {
  mesh(sphere, materials.eye, [.43,1.96,side*.39], [.075,.075,.04]);
});

[-1,1].forEach((side) => {
  mesh(sphere, materials.black, [-.05,1.16,side*.53], [.49,.68,.16], [side*.08,0,-.2]);
  mesh(new THREE.BoxGeometry(.48,.085,.035), materials.white, [.03,1.3,side*.69], [1,1,1], [0,0,-.27]);
  mesh(new THREE.BoxGeometry(.41,.07,.035), materials.white, [-.09,1.11,side*.69], [1,1,1], [0,0,-.31]);
});

[-.16,0,.16].forEach((z, index) => {
  mesh(sphere, materials.black, [-.46,.49,z], [.19,.67,.105], [0,0,.37 + (index-1)*.025]);
  mesh(new THREE.BoxGeometry(.14,.06,.05), materials.white, [-.56,.68,z + .01], [1,1,1], [0,0,.37]);
});

[-.22,.22].forEach((z) => {
  mesh(new THREE.CylinderGeometry(.026,.032,.38,12), materials.feet, [.1,.43,z], [1,1,1], [0,0,.04]);
  mesh(new THREE.CylinderGeometry(.018,.022,.28,10), materials.feet, [.23,.22,z], [1,1,1], [0,0,-1.25]);
  mesh(new THREE.CylinderGeometry(.016,.02,.22,10), materials.feet, [.08,.22,z], [1,1,1], [0,0,-1.5]);
});

const perch = new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,2.65,24), materials.perch);
perch.rotation.z = Math.PI / 2;
perch.position.set(0,.2,0);
perch.castShadow = true;
perch.receiveShadow = true;
scene.add(perch);

const floor = new THREE.Mesh(new THREE.CircleGeometry(1.55,64), new THREE.ShadowMaterial({ color:0x29483b, opacity:.12 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -.05;
floor.receiveShadow = true;
scene.add(floor);

const clock = new THREE.Clock();
function resize() {
  const { clientWidth:w, clientHeight:h } = canvas;
  const dpr = Math.min(devicePixelRatio,2);
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
  }
}

renderer.setAnimationLoop(() => {
  resize();
  const elapsed = clock.getElapsedTime();
  if (!reducedMotion) {
    bird.position.y = Math.sin(elapsed*2.1)*.018;
    bird.rotation.z = Math.sin(elapsed*1.25)*.012;
  }
  controls.update();
  renderer.render(scene,camera);
});
