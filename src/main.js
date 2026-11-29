import * as THREE from 'three';
import { World } from './world/World.js';
import { Player } from './world/Player.js';
import { CameraRig } from './world/CameraRig.js';
import { setupSky } from './world/sky.js';
import { setupPostFX } from './world/postfx.js';
import { Input } from './input.js';
import { HUD } from './ui/hud.js';
import { Minimap } from './ui/minimap.js';
import { setModalListener, isModalOpen, closeModal } from './ui/modal.js';
import { MissionManager } from './missions/MissionManager.js';
import { Cargo } from './missions/Cargo.js';
import { sound } from './audio/sound.js';
import { progress as assetProgress } from './world/assets.js';
import { WORLD, NODE_POSITIONS, zoneAt } from './data/layout.js';
import { REGIONS, PATHWAY_LABELS } from './data/pathways.js';
import { validateGraph, nodeById } from './graph.js';

// ---- sanity-check the biochemistry data before building anything ------------
const problems = validateGraph(NODE_POSITIONS);
if (problems.length) console.error('Pathway data problems:', problems);
else console.info('Pathway graph OK');

// ---- renderer ------------------------------------------------------------------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 900);

const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
const IS_SMALL = Math.min(window.innerWidth, window.innerHeight) < 600;
if (IS_TOUCH) document.body.classList.add('touch');

const sky = setupSky(scene, renderer, { shadowSize: IS_TOUCH ? 1024 : 2048 });
const world = new World(scene, renderer, { sunDirection: sky.sunDirection });

// ---- loading screen: scanned assets stream in from Poly Haven ---------------------
const loadingText = document.querySelector('#loading p');
assetProgress.listeners.push((p) => { loadingText.textContent = `Loading photoscanned assets… ${p.done}/${p.total}`; });
await world.init();
const hud = new HUD();

// movement stays on the network, one-way roads cannot be walked against their arrow, and a
// road-closed barricade is solid unless you jump it
let oneWayToastAt = -1e9, barrierToastAt = -1e9;
let onRoad = null;    // the road strip the explorer was last on (keeps you on your own walkway at a bridge)
const player = new Player(scene, WORLD.spawn, world.terrain, (x, z, px, pz, airY = 0) => {
  let c = world.clampToNetwork(x, z, onRoad);
  if (px !== undefined) {
    const o = world.oneWayCheck(px, pz, c.x, c.z, onRoad);
    if (o.blockedBy) {
      if (performance.now() - oneWayToastAt > 5000) {
        oneWayToastAt = performance.now();
        const r = o.blockedBy.data;
        sound.play('blocked');
        hud.toast(`<b>One-way road.</b> ${r.enzyme} is irreversible: it only runs ${nodeById[r.from].abbr} → ${nodeById[r.to].abbr}.${r.bypassOf ? '' : ' The cell needs a bypass enzyme to come back this way.'}`, 'bad', 5000);
      }
      c = world.clampToNetwork(o.x, o.z, onRoad);
    }
    const b = world.barrierCheck(px, pz, c.x, c.z, airY, onRoad);
    if (b.blockedBy) {
      if (performance.now() - barrierToastAt > 4000) {
        barrierToastAt = performance.now();
        sound.play('blocked');
        hud.toast(`<b>Road closed.</b> ${b.blockedBy.data.enzyme} is out of action and nothing passes here.<br><span class="small">Jump the barricade (<kbd>Space</kbd>) to see what lies beyond it.</span>`, 'bad', 4500);
      }
      c = world.clampToNetwork(b.x, b.z, onRoad);
    }
  }
  onRoad = c.onEdge || null;
  return c;
});
player.liftAt = (x, z) => world.bridgeLift(x, z, onRoad);
player.onLand = () => sound.play('land');
player.setFirstPerson(true);
const rig = new CameraRig(camera);
const input = new Input(renderer.domElement, { joystick: document.getElementById('joystick') });
input.pointerLockWanted = !IS_TOUCH;
const minimap = new Minimap(document.getElementById('minimap'));
scene.add(camera);                       // so the carried molecule (a child of the camera) renders
const cargo = new Cargo(scene, camera);
const missions = new MissionManager({ world, player, hud, sound, cargo, rig });
const postfx = setupPostFX(renderer, scene, camera);
camera.fov = 68;
camera.updateProjectionMatrix();

setModalListener((open) => { input.suspended = open; if (open) input.releasePointer(); });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  postfx.resize(window.innerWidth, window.innerHeight);
});

// ---- audio starts on the first gesture ----------------------------------------------
const startAudio = () => { sound.start(); };
window.addEventListener('keydown', startAudio);
window.addEventListener('pointerdown', startAudio);

const soundBtn = document.getElementById('btn-sound');
const qualityBtn = document.getElementById('btn-quality');
const refreshSettingsUI = () => {
  soundBtn.textContent = sound.enabled ? '🔊 Sound on (T)' : '🔇 Sound off (T)';
  qualityBtn.textContent = `✨ Graphics: ${postfx.quality} (Q)`;
  world.setQuality(postfx.quality);
  // render at the display's native resolution on medium/high; low renders lighter; phones stay light
  const cap = IS_TOUCH ? (postfx.quality === 'high' ? 1.5 : 1.0) : (postfx.quality === 'low' ? 1.25 : 2);
  const ratio = Math.min(window.devicePixelRatio || 1, cap);
  if (renderer.getPixelRatio() !== ratio) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    postfx.resize(window.innerWidth, window.innerHeight);
  }
};
sound.onChange(refreshSettingsUI);
soundBtn.addEventListener('click', () => { sound.start(); sound.toggle(); refreshSettingsUI(); });
qualityBtn.addEventListener('click', () => { postfx.cycleQuality(); refreshSettingsUI(); });
if (IS_TOUCH || IS_SMALL) postfx.setQuality('low');   // phones and tablets start light; Q (or the Missions board) can raise it
refreshSettingsUI();

// ---- touch buttons --------------------------------------------------------------------
document.getElementById('tb-inspect').addEventListener('click', () => { sound.start(); inspectNearby(); });
document.getElementById('tb-map').addEventListener('click', () => { hud.toggleMinimap(); minimap.visible = !minimap.visible; });
document.getElementById('tb-missions').addEventListener('click', () => { sound.start(); missions.openBoard(); });
document.getElementById('tb-hint').addEventListener('click', () => missions.hint());
const jump = () => { if (!input.suspended && player.jump()) sound.play('jump'); };
const tbJump = document.getElementById('tb-jump');
tbJump.addEventListener('touchstart', (e) => { e.preventDefault(); sound.start(); jump(); }, { passive: false });
tbJump.addEventListener('click', () => { sound.start(); jump(); });
// long-press the map button to reveal the sound / graphics settings on touch devices
let mapPress = null;
document.getElementById('tb-map').addEventListener('touchstart', () => { mapPress = setTimeout(() => document.getElementById('settings-bar').classList.toggle('open'), 600); }, { passive: true });
document.getElementById('tb-map').addEventListener('touchend', () => clearTimeout(mapPress));

// ---- key bindings ------------------------------------------------------------------
input.on('keydown', (k) => {
  if (isModalOpen()) { if (k === 'escape') closeModal(); return; }
  if (k === 'm') { hud.toggleMinimap(); minimap.visible = !minimap.visible; sound.play('ui'); }
  else if (k === 'tab') missions.openBoard();
  else if (k === 'h') missions.hint();
  else if (k === 'e') inspectNearby();
  else if (k === ' ') jump();
  else if (k === 't') { sound.toggle(); refreshSettingsUI(); }
  else if (k === 'q') { postfx.cycleQuality(); refreshSettingsUI(); hud.toast(`Graphics quality: <b>${postfx.quality}</b>`, 'info', 2000); }
  else if (k === 'escape') hud.hideInspect();
});
document.getElementById('btn-missions').addEventListener('click', () => missions.openBoard());
document.getElementById('btn-hint').addEventListener('click', () => missions.hint());
document.getElementById('btn-abandon').addEventListener('click', () => missions.abandon());

function inspectNearby() {
  if (hud.inspectOpen) { hud.hideInspect(); return; }
  if (missions.interact()) return;        // pick up / deliver takes priority over reading signs
  const near = world.nearestNode(player.position, 8);
  if (near) { hud.showInspectNode(near.node.data.id, world.blocked); sound.play('open'); return; }
  const edge = world.nearestEdge(player.position, 4);
  if (edge) { hud.showInspectEdge(edge.edge.data.id, world.blocked); sound.play('open'); }
}

// ---- location bar -------------------------------------------------------------------
function updateLocation() {
  const near = world.nearestNode(player.position, 8);
  if (near) {
    const m = near.node.data;
    hud.setLocation(`${m.name} (${m.abbr})`, `${REGIONS[m.region].name} · ${m.compartment} · press <kbd>E</kbd> to inspect`);
    return;
  }
  const e = world.nearestEdge(player.position, 4);
  if (e) {
    const r = e.edge.data;
    const closed = world.blocked.has(r.id);
    hud.setLocation(`${r.enzyme}${closed ? ' — ROAD CLOSED' : ''}`,
      `${nodeById[r.from].abbr} ${r.reversible ? '⇌' : '→'} ${nodeById[r.to].abbr} · ${PATHWAY_LABELS[r.pathway] || r.pathway} · press <kbd>E</kbd> for details`);
    return;
  }
  const any = world.nearestNode(player.position);
  hud.setLocation(REGIONS[any.node.data.region].name, `Nearest landmark: ${any.node.data.name}`);
}

// ---- adaptive quality: only ever step 'high' down to 'medium' --------------------------
let fpsAccum = 0, fpsFrames = 0, fpsWarmup = 4, autoDone = false;
function autoQuality(dt) {
  if (autoDone || document.hidden) return;
  if (fpsWarmup > 0) { fpsWarmup -= dt; return; }
  fpsAccum += dt; fpsFrames++;
  if (fpsAccum < 3) return;
  const fps = fpsFrames / fpsAccum;
  fpsAccum = 0; fpsFrames = 0;
  if (fps < 24 && postfx.quality === 'high') {
    postfx.setQuality('medium');
    refreshSettingsUI();
    hud.toast('Switched graphics to <b>medium</b> to keep things smooth (press Q to change).', 'info', 4000);
  }
  autoDone = true;
}

// ---- main loop -------------------------------------------------------------------
const clock = new THREE.Clock();
let locTimer = 0;
const furnace = NODE_POSITIONS.acetylcoa;
const fountain = NODE_POSITIONS.glucose;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const axis = input.moveAxis();
  const look = input.suspended ? { dx: 0, dy: 0, wheel: 0 } : input.consumeLook();
  if (input.suspended) input.consumeLook();
  const moving = axis.x !== 0 || axis.z !== 0;
  player.update(dt, axis, rig.yaw, input.down('shift') || input.joystickRunning);
  rig.update(dt, player.position, look, moving, { x: 0, y: 0 }, player.speed);
  world.update(dt, player.position, camera.position);
  sky.update(player.position, camera.position, dt);
  missions.update(dt);
  autoQuality(dt);

  const p = player.position;
  const waterDist = Math.min(world.lakeDistance(p), Math.max(0, Math.hypot(p.x - fountain.x, p.z - fountain.z) - 3) + 10);
  const fireDist = Math.hypot(p.x - furnace.x, p.z - furnace.z);
  sound.setZone(zoneAt(p.x, p.z) === 'cloud' ? 'cloud' : 'valley');   // the roundabout has its own music bed
  sound.update(dt, { speed: player.speed, running: player.running, waterDist, fireDist });

  locTimer += dt;
  if (locTimer > 0.15) {
    locTimer = 0;
    updateLocation();
    if (!missions.interaction()) hud.clearPromptLabel();
    minimap.draw(player.position, rig.facingHeading, missions.mapState());
  }
  postfx.render(dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

document.getElementById('loading').classList.add('hide');
frame();

// expose for debugging / automated checks
window.__game = { world, player, missions, rig, camera, scene, renderer, sky, postfx, sound, cargo };
