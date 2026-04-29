import * as dat from "lil-gui";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

import fliesFragmentShader from "./shaders/fireflies/fragment.glsl";
import fliesVertexShader from "./shaders/fireflies/vertex.glsl";

import portalFragmentShader from "./shaders/portal/fragment.glsl";
import portalVertexShader from "./shaders/portal/vertex.glsl";

/**
 * Base
 */
// Debug

const debugObject = {};
const gui = new dat.GUI({
  width: 250,
});

// Canvas
const canvas = document.querySelector("canvas.webgl");

// Scene
const scene = new THREE.Scene();

/**
 * Loaders
 */
// Texture loader
const textureLoader = new THREE.TextureLoader();

// Draco loader
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("./DRACOLoader.js");

// GLTF loader
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(DRACOLoader);

const bakedTexture = textureLoader.load("baking.jpg");
bakedTexture.flipY = false;
bakedTexture.encoding = THREE.sRGBEncoding;

const bakedMaterial = new THREE.MeshBasicMaterial({
  map: bakedTexture,
});

debugObject.portalInnerColor = "#243770";
debugObject.portalOuterColor = "#b0c4c2";

const portalLightMaterial = new THREE.ShaderMaterial({
  vertexShader: portalVertexShader,
  fragmentShader: portalFragmentShader,
  side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 },
    uInnerColor: { value: new THREE.Color(debugObject.portalInnerColor) },
    uOuterColor: { value: new THREE.Color(debugObject.portalOuterColor) },
  },
});

gui
  .addColor(debugObject, "portalInnerColor")
  .onChange((v) => portalLightMaterial.uniforms.uInnerColor.value.set(v));
gui
  .addColor(debugObject, "portalOuterColor")
  .onChange((v) => portalLightMaterial.uniforms.uOuterColor.value.set(v));

const poleLightMaterial = new THREE.MeshBasicMaterial({
  color: "#FFFFE5",
});

// MODELS
gltfLoader.load("./portal-scene-no-compression.glb", (gltf) => {
  const bakedScene = gltf.scene.children.find((item) => item.name === "baked");
  bakedScene.material = bakedMaterial;

  const poleLightRight = gltf.scene.children.find(
    (item) => item.name === "poleLightRight",
  );
  const poleLightLeft = gltf.scene.children.find(
    (item) => item.name === "poleLightLeft",
  );
  const portalLight = gltf.scene.children.find(
    (item) => item.name === "portalLight",
  );

  portalLight.material = portalLightMaterial;
  poleLightRight.material = poleLightMaterial;
  poleLightLeft.material = poleLightMaterial;

  const portalScene = gltf.scene;
  portalScene.rotation.set(0, Math.PI * 1.3, 0);
  scene.add(portalScene);
});

// FIREFLIES
const fliesGeometry = new THREE.BufferGeometry();
const fliesCount = 50;
const fliesPosition = new Float32Array(fliesCount * 3);
const scaleArray = new Float32Array(fliesCount);

for (let i = 0; i < fliesCount; i++) {
  fliesPosition[i * 3 + 0] = (Math.random() - 0.5) * 4;
  fliesPosition[i * 3 + 1] = Math.random() * 2;
  fliesPosition[i * 3 + 2] = (Math.random() - 0.5) * 4;

  scaleArray[i] = Math.random();
}

fliesGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(fliesPosition, 3),
);
fliesGeometry.setAttribute("aScale", new THREE.BufferAttribute(scaleArray, 1));

const fliesMaterial = new THREE.ShaderMaterial({
  vertexShader: fliesVertexShader,
  fragmentShader: fliesFragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uPixel: { value: Math.min(window.devicePixelRatio, 2) },
    uSize: { value: 35 },
  },
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

gui
  .add(fliesMaterial.uniforms.uSize, "value")
  .min(10)
  .max(120)
  .step(2)
  .name("Flies size");

const fliesMesh = new THREE.Points(fliesGeometry, fliesMaterial);
scene.add(fliesMesh);

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

window.addEventListener("resize", () => {
  // Update sizes
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  // Update camera
  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  // Update renderer
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  fliesMaterial.uniforms.uPixel.value = Math.min(window.devicePixelRatio, 2);
});

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(
  45,
  sizes.width / sizes.height,
  0.1,
  100,
);
camera.position.x = 4;
camera.position.y = 2;
camera.position.z = 4;
scene.add(camera);

// Controls
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;

// debugObject.clearColor = "#262626";
debugObject.clearColor = "#201919";
renderer.setClearColor(debugObject.clearColor);
gui
  .addColor(debugObject, "clearColor")
  .onChange((v) => renderer.setClearColor(v));

/**
 * Animate
 */
const clock = new THREE.Clock();

const tick = () => {
  const elapsedTime = clock.getElapsedTime();
  fliesMaterial.uniforms.uTime.value = elapsedTime;
  portalLightMaterial.uniforms.uTime.value = elapsedTime;

  // Update controls
  controls.update();

  // Render
  renderer.render(scene, camera);

  // Call tick again on the next frame
  window.requestAnimationFrame(tick);
};

tick();
