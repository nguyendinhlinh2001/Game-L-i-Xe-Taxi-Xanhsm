import * as THREE from "three";

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd5d2);
scene.fog = new THREE.Fog(0x9bd5d2, 75, 235);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$("view").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe6ffff, 0x59716a, 2.1));
const sun = new THREE.DirectionalLight(0xfff3d9, 2.4);
sun.position.set(-35, 65, -20);
scene.add(sun);

const colors = {
  road: 0x374345, sidewalk: 0xa9b8b2, grass: 0x70a985, mint: 0x00bfa5,
  darkMint: 0x00897b, white: 0xf2f5ee, yellow: 0xffd24f, red: 0xff5363
};
const materials = {};
for (const [key, color] of Object.entries(colors)) materials[key] = new THREE.MeshLambertMaterial({ color });
const mat = (color) => new THREE.MeshLambertMaterial({ color });
const world = new THREE.Group();
scene.add(world);

function box(parent, x, y, z, w, h, d, material, cast = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

// Long, light-weight street layout with reusable basic geometry.
box(world, 0, -0.28, 0, 17, .45, 1200, materials.road);
box(world, 0, -.54, 0, 30, .12, 1200, materials.grass);
for (const side of [-1, 1]) {
  box(world, side * 9.2, -.12, 0, 1.5, .28, 1200, materials.sidewalk);
  box(world, side * 12.2, -.47, 0, 4.1, .12, 1200, materials.grass);
}
for (let z = -580; z <= 580; z += 13) {
  box(world, 0, -.035, z, .18, .025, 5.2, materials.white);
  box(world, -3.2, -.025, z, .12, .02, 4.3, materials.yellow);
  box(world, 3.2, -.025, z, .12, .02, 4.3, materials.yellow);
}
for (const z of [-180, 0, 180, 360]) {
  for (let lane = -2; lane <= 2; lane++) {
    box(world, lane * 1.05, -.018, z, .68, .035, 7, materials.white);
  }
}

const buildingMats = [0xbcc9c0,0xe3bda1,0x93b6b8,0xd1a9a8,0xc3b7dc,0xd5cfaa].map(mat);
for (let z = -570, i = 0; z < 590; z += 34, i++) {
  for (const side of [-1, 1]) {
    const height = 10 + ((i * 13 + (side + 1) * 7) % 25);
    const width = 8 + (i % 3) * 2;
    const x = side * (17 + (i % 2) * 2);
    box(world, x, height / 2 - .45, z, width, height, 17, buildingMats[(i + (side > 0 ? 2 : 0)) % buildingMats.length]);
    box(world, x, height + .08 - .45, z, width + .5, .25, 17.4, mat(0xe7d9bb));
    box(world, x, height * .48, z - 8.58, width * .72, height * .72, .05, mat(0x4c7776));
  }
  if (i % 2 === 0) {
    for (const side of [-1, 1]) {
      const tx = side * (7.4 + (i % 3) * .35), tz = z + 9;
      box(world, tx, .42, tz, .22, .9, .22, mat(0x765d43));
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), mat(i % 4 === 0 ? 0x3e9867 : 0x52a875));
      crown.position.set(tx, 1.55, tz);
      world.add(crown);
    }
  }
  if (i % 3 === 0) {
    for (const side of [-1, 1]) {
      const lx = side * 7.7, lz = z + 16;
      box(world, lx, 2.3, lz, .12, 4.5, .12, mat(0x586e68));
      box(world, lx, 4.52, lz, .85, .12, .3, mat(0xc9f7d8));
    }
  }
}

// Clearly visible solar charging posts are placed along both curbs.
const chargers = [];
for (const z of [-100, 100, 300, 500, -300, -500]) {
  const x = z < 0 && Math.abs(z) % 400 === 100 ? -7.5 : 7.5;
  const station = new THREE.Group();
  station.position.set(x, 0, z);
  world.add(station);
  box(station, 0, .78, 0, 1.2, 1.55, .7, mat(0x087c65), true);
  box(station, 0, 1.25, -.37, .82, .35, .04, mat(0x63ffe1));
  box(station, 0, .28, 0, 1.5, .12, 1, mat(0x00d3a8));
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.15, .12), mat(0xffffff));
  sign.position.set(0, 2.2, -.43);
  station.add(sign);
  box(station, 0, 2.2, -.5, 1.42, 1.85, .06, mat(0x087c65));
  const word = box(station, 0, 2.38, -.55, .85, .24, .04, mat(0x7affe0));
  word.userData.isSign = true;
  chargers.push(station);
}

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, .1, 500);
camera.position.set(0, 5, -10);
const cameraLook = new THREE.Vector3(0, 1, 8);
let topDown = false;

const vehicleSpecs = [
  { id: "bike", name: "Xanh SM Bike", kind: "bike", cost: 0, icon: "◉", note: "Xe máy điện • linh hoạt trong phố" },
  { id: "taxi", name: "Xanh SM Taxi", kind: "taxi", cost: 150000, icon: "▰", note: "Ô tô điện VF 5 • bền bỉ, rộng rãi" },
  { id: "luxury", name: "Xanh SM Luxury", kind: "luxury", cost: 450000, icon: "◆", note: "VF 8 • êm ái, sức mạnh vượt trội" }
];
let save = { money: 100000, unlocked: ["bike"], vehicle: "bike", trips: 0, rating: 5 };
try {
  const stored = JSON.parse(localStorage.getItem("xanh-sm-driver-save") || "null");
  if (stored && typeof stored === "object") {
    save.money = Number.isFinite(stored.money) ? Math.max(0, stored.money) : save.money;
    save.unlocked = Array.isArray(stored.unlocked) ? stored.unlocked.filter(id => vehicleSpecs.some(v => v.id === id)) : save.unlocked;
    if (!save.unlocked.includes("bike")) save.unlocked.unshift("bike");
    save.vehicle = save.unlocked.includes(stored.vehicle) ? stored.vehicle : "bike";
    save.trips = Number.isFinite(stored.trips) ? Math.max(0, stored.trips) : 0;
    save.rating = Number.isFinite(stored.rating) ? THREE.MathUtils.clamp(stored.rating, 1, 5) : 5;
  }
} catch (error) {
  console.warn("Không đọc được tiến trình đã lưu.", error);
}
function persist() {
  try { localStorage.setItem("xanh-sm-driver-save", JSON.stringify(save)); }
  catch (error) { console.warn("Không thể lưu tiến trình.", error); }
}

const riderMaterials = { body: mat(0x00bfa5), dark: mat(0x163f3a), helmet: mat(0x00a88f), glass: mat(0x98d6d3), tire: mat(0x182122), skin: mat(0xc98964), light: mat(0xfff3cc) };
let vehicle = new THREE.Group();
scene.add(vehicle);
const wheelGeometry = new THREE.CylinderGeometry(.33, .33, .16, 10);
wheelGeometry.rotateZ(Math.PI / 2);
function makeBike(parent) {
  const bike = new THREE.Group();
  box(bike, 0, .78, 0, .46, .38, 1.5, riderMaterials.body, true);
  box(bike, 0, 1.05, .28, .48, .55, .52, riderMaterials.body, true);
  box(bike, 0, 1.42, .25, .48, .12, .78, riderMaterials.dark);
  box(bike, 0, .98, -.54, .38, .52, .48, riderMaterials.dark);
  for (const z of [-.6, .65]) {
    const wheel = new THREE.Mesh(wheelGeometry, riderMaterials.tire);
    wheel.position.set(0, .36, z);
    bike.add(wheel);
  }
  const handle = box(bike, 0, 1.45, .62, 1.05, .07, .08, riderMaterials.dark);
  handle.rotation.z = -.02;
  // Seated driver with a distinctive teal helmet.
  box(bike, 0, 1.55, -.08, .42, .62, .35, riderMaterials.dark, true);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 10, 8), riderMaterials.skin);
  head.position.set(0, 2.02, .12);
  bike.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(.29, 10, 7, 0, Math.PI * 2, 0, Math.PI * .58), riderMaterials.helmet);
  helmet.position.set(0, 2.1, .1);
  bike.add(helmet);
  box(bike, 0, 1.96, .34, .35, .12, .04, riderMaterials.glass);
  box(bike, 0, 1.02, .73, .25, .13, .08, riderMaterials.light);
  parent.add(bike);
  return bike;
}
function makeCar(parent, luxury = false) {
  const car = new THREE.Group();
  const bodyMat = mat(luxury ? 0x008c7d : 0x00a98f);
  const width = luxury ? 1.8 : 1.62;
  box(car, 0, .66, 0, width, .72, 3.2, bodyMat, true);
  box(car, 0, 1.22, -.2, width * .82, .72, 1.65, riderMaterials.glass, true);
  box(car, 0, 1.28, .63, width * .83, .56, .8, mat(0x234d4b));
  box(car, 0, .29, 0, width + .12, .16, 2.8, riderMaterials.dark);
  for (const x of [-width / 2, width / 2]) {
    for (const z of [-1.03, 1.03]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .18, 12), riderMaterials.tire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, .38, z);
      car.add(wheel);
    }
  }
  for (const x of [-.48, .48]) box(car, x, .82, 1.62, .2, .14, .05, riderMaterials.light);
  for (const x of [-.48, .48]) box(car, x, .8, -1.62, .2, .14, .05, mat(0xff4450));
  if (!luxury) box(car, 0, 1.65, -.2, .72, .12, .38, mat(0xffd24f));
  parent.add(car);
  return car;
}
function buildVehicle(id) {
  vehicle.clear();
  vehicle = new THREE.Group();
  scene.add(vehicle);
  if (id === "bike") makeBike(vehicle);
  else makeCar(vehicle, id === "luxury");
}
buildVehicle(save.vehicle);

const navArrow = new THREE.Group();
const arrowMat = new THREE.MeshLambertMaterial({ color: 0x66ffe1, emissive: 0x16b99b, emissiveIntensity: .7 });
const arrowStem = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .8, 6), arrowMat);
arrowStem.rotation.x = Math.PI / 2;
arrowStem.position.set(0, 2.6, .18);
navArrow.add(arrowStem);
const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(.3, .56, 6), arrowMat);
arrowHead.rotation.x = Math.PI / 2;
arrowHead.position.set(0, 2.6, .6);
navArrow.add(arrowHead);
scene.add(navArrow);

const marker = new THREE.Group();
scene.add(marker);
let markerBeam, markerRing;
function setMarkerColor(color) {
  for (const child of marker.children) {
    child.geometry?.dispose();
    if (Array.isArray(child.material)) child.material.forEach(material => material.dispose());
    else child.material?.dispose();
  }
  marker.clear();
  const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .48, depthWrite: false });
  markerBeam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .8, 7, 8, 1, true), beamMat);
  markerBeam.position.y = 3.7;
  marker.add(markerBeam);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(.56, 0), new THREE.MeshBasicMaterial({ color }));
  orb.position.y = 7.4;
  marker.add(orb);
  markerRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, .09, 6, 18), new THREE.MeshBasicMaterial({ color }));
  markerRing.rotation.x = Math.PI / 2;
  markerRing.position.y = .08;
  marker.add(markerRing);
}
setMarkerColor(0x32f2b0);

const npcCars = [];
const npcColors = [0xf2f0e9,0x338dc0,0xffbd54,0x6a8e7c,0x9e7bc0,0xe66b65];
for (let i = 0; i < 9; i++) {
  const group = new THREE.Group();
  const npcColor = mat(npcColors[i % npcColors.length]);
  box(group, 0, .58, 0, 1.45, .62, 2.6, npcColor);
  box(group, 0, 1.03, -.12, 1.13, .45, 1.25, mat(0x6f9c9b));
  for (const x of [-.72,.72]) for (const z of [-.8,.8]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.12,8), riderMaterials.tire);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x,.31,z);
    group.add(wheel);
  }
  group.position.set((i % 2 ? -1 : 1) * (1.7 + (i % 3) * .9), 0, -160 + i * 41);
  group.userData.speed = 3 + (i % 4) * .8;
  scene.add(group);
  npcCars.push(group);
}

const inputs = { left: false, right: false, throttle: false, brake: false, reverse: false };
const keyMap = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "throttle", KeyW: "throttle", ArrowDown: "reverse", KeyS: "reverse", Space: "brake" };
window.addEventListener("keydown", (event) => {
  const control = keyMap[event.code];
  if (control) { inputs[control] = true; event.preventDefault(); }
});
window.addEventListener("keyup", (event) => {
  const control = keyMap[event.code];
  if (control) { inputs[control] = false; event.preventDefault(); }
});
window.addEventListener("blur", () => Object.keys(inputs).forEach(key => inputs[key] = false));
document.querySelectorAll("[data-control]").forEach(button => {
  const control = button.dataset.control;
  const release = (event) => {
    event.preventDefault();
    inputs[control] = false;
    button.classList.remove("active");
  };
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    inputs[control] = true;
    button.classList.add("active");
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

let playerX = 0, playerZ = 0, speed = 0, battery = 100;
let trip = null, tripOffer = null, offerTimer = 4;
let chargingCooldown = 0, collisionCooldown = 0, toastTimeout;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2300);
}
function moneyText(value) { return `${Math.round(value).toLocaleString("vi-VN")} đ`; }
function setMoney(value) { save.money = Math.max(0, Math.round(value)); }
function updateHud() {
  $("money").textContent = moneyText(save.money);
  $("shop-money").textContent = moneyText(save.money);
  $("battery").textContent = `${Math.ceil(battery)}%`;
  $("speed").textContent = String(Math.round(Math.abs(speed)));
  $("speed-large").textContent = String(Math.round(Math.abs(speed)));
  $("speed-bar").style.width = `${Math.min(100, Math.abs(speed) / 85 * 100)}%`;
  $("rating").textContent = save.rating.toFixed(1);
}
function offerTrip() {
  const pickupDistance = 35 + Math.random() * 45;
  const dropDistance = 90 + Math.random() * 130;
  const pickupZ = playerZ + pickupDistance;
  const dropZ = pickupZ + dropDistance;
  const names = ["Bến xe trung tâm", "Phố đi bộ", "Công viên Thống Nhất", "Nhà hát thành phố", "Ga Metro", "Trung tâm thương mại"];
  tripOffer = {
    pickup: { x: (Math.random() - .5) * 5, z: pickupZ },
    drop: { x: (Math.random() - .5) * 5, z: dropZ },
    pickupName: names[Math.floor(Math.random() * names.length)],
    dropName: names[Math.floor(Math.random() * names.length)],
    fare: 32000 + Math.round(dropDistance / 8) * 1800,
    distance: (pickupDistance + dropDistance) / 10
  };
  $("pickup-name").textContent = tripOffer.pickupName;
  $("drop-name").textContent = tripOffer.dropName;
  $("trip-distance").textContent = `${tripOffer.distance.toFixed(1).replace(".", ",")} km`;
  $("trip-fare").textContent = moneyText(tripOffer.fare);
  $("trip-state").textContent = "CUỐC MỚI";
  $("accept-trip").textContent = "Nhận cuốc";
  $("accept-trip").disabled = false;
  $("skip-trip").hidden = false;
  $("dismiss-offer").hidden = false;
  $("trip-card").hidden = false;
}
function acceptTrip() {
  if (!tripOffer) return;
  trip = { ...tripOffer, phase: "pickup" };
  tripOffer = null;
  $("accept-trip").textContent = "Đang chở khách";
  $("accept-trip").disabled = true;
  $("skip-trip").hidden = true;
  $("dismiss-offer").hidden = true;
  $("trip-card").hidden = true;
  setMarkerColor(0x32f2b0);
  showToast("Đã nhận cuốc! Điểm đón đang được dẫn đường.");
}
function skipTrip() {
  tripOffer = null;
  trip = null;
  $("accept-trip").textContent = "Nhận cuốc";
  $("accept-trip").disabled = false;
  $("skip-trip").hidden = false;
  $("dismiss-offer").hidden = false;
  $("trip-card").hidden = true;
  offerTimer = 18;
}
$("accept-trip").addEventListener("click", acceptTrip);
$("skip-trip").addEventListener("click", skipTrip);
$("dismiss-offer").addEventListener("click", skipTrip);
$("camera-button").addEventListener("click", () => { topDown = !topDown; showToast(topDown ? "Đã chuyển sang góc nhìn cao." : "Đã chuyển sang góc nhìn bám đuôi."); });
$("shop-button").addEventListener("click", () => { renderShop(); $("shop-modal").hidden = false; });
$("close-shop").addEventListener("click", () => $("shop-modal").hidden = true);
$("shop-modal").addEventListener("click", event => { if (event.target === $("shop-modal")) $("shop-modal").hidden = true; });
function renderShop() {
  const list = $("vehicle-list");
  list.replaceChildren();
  for (const spec of vehicleSpecs) {
    const unlocked = save.unlocked.includes(spec.id);
    const active = save.vehicle === spec.id;
    const card = document.createElement("div");
    card.className = "vehicle-card";
    const icon = document.createElement("div");
    icon.className = "vehicle-icon";
    icon.textContent = spec.icon;
    const info = document.createElement("div");
    info.className = "vehicle-info";
    const title = document.createElement("strong");
    title.textContent = spec.name;
    const note = document.createElement("small");
    note.textContent = spec.note;
    info.append(title, note);
    const action = document.createElement("button");
    action.className = "vehicle-action";
    action.textContent = active ? "Đang dùng" : unlocked ? "Chọn xe" : moneyText(spec.cost);
    action.disabled = active || (!unlocked && save.money < spec.cost);
    action.addEventListener("click", () => {
      if (!unlocked) {
        if (save.money < spec.cost) return;
        setMoney(save.money - spec.cost);
        save.unlocked.push(spec.id);
      }
      save.vehicle = spec.id;
      buildVehicle(spec.id);
      persist();
      updateHud();
      renderShop();
      showToast(`Đã chọn ${spec.name}. Chúc bạn thượng lộ bình an!`);
    });
    card.append(icon, info, action);
    list.append(card);
  }
}
persist();
updateHud();

function damage() {
  setMoney(save.money - 7000);
  save.rating = Math.max(1, Math.round((save.rating - .1) * 10) / 10);
  persist();
  showToast("Va chạm! Trừ 7.000 đ sửa xe và giảm đánh giá.");
}
function rescue() {
  battery = 35;
  speed = 0;
  setMoney(save.money - 25000);
  persist();
  showToast("Cứu hộ đã đến. Pin +35%, phí cứu hộ 25.000 đ.");
}
function updateTrip(dt) {
  if (!trip) {
    marker.visible = false;
    navArrow.visible = false;
    offerTimer -= dt;
    if (offerTimer <= 0) { offerTrip(); offerTimer = 35; }
    return;
  }
  marker.visible = true;
  navArrow.visible = true;
  const target = trip.phase === "pickup" ? trip.pickup : trip.drop;
  const distance = Math.hypot(target.x - playerX, target.z - playerZ);
  marker.position.set(target.x, -.35, target.z);
  navArrow.position.set(playerX, .1, playerZ);
  navArrow.rotation.y = Math.atan2(target.x - playerX, target.z - playerZ);
  marker.rotation.y += dt * 1.4;
  if (distance < 4.2) {
    if (trip.phase === "pickup") {
      trip.phase = "drop";
      setMarkerColor(0xff5967);
      showToast("Đã đón khách. Tiếp tục đến điểm trả nhé!");
      $("trip-card").hidden = false;
      $("trip-state").textContent = "ĐANG CHỞ KHÁCH";
      $("accept-trip").textContent = "Đang chở khách";
      $("skip-trip").hidden = true;
      $("dismiss-offer").hidden = true;
    } else {
      const fare = trip.fare;
      setMoney(save.money + fare);
      save.trips++;
      persist();
      trip = null;
      $("accept-trip").textContent = "Nhận cuốc";
      $("accept-trip").disabled = false;
      $("skip-trip").hidden = false;
      $("dismiss-offer").hidden = false;
      $("trip-card").hidden = true;
      setMarkerColor(0x32f2b0);
      offerTimer = 13;
      showToast(`Hoàn thành cuốc! Bạn nhận ${moneyText(fare)}.`);
    }
  }
}

function drawMap() {
  const canvas = $("minimap"), ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height, scale = .42;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#143a35"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#64716d"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#a3a99a"; ctx.fillRect(13, 0, 4, h); ctx.fillRect(w - 17, 0, 4, h);
  ctx.strokeStyle = "#e2d38a"; ctx.lineWidth = 1; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.setLineDash([]);
  if (trip) {
    const goal = trip.phase === "pickup" ? trip.pickup : trip.drop;
    ctx.fillStyle = trip.phase === "pickup" ? "#3dffd0" : "#ff6670";
    const px = w / 2 + (goal.x - playerX) * 4.1;
    const py = h / 2 - (goal.z - playerZ) * scale;
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.globalAlpha = .5;
    ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(px, py); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#57ffe0";
  ctx.save(); ctx.translate(w / 2 + playerX * 4.1, h / 2);
  ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.restore();
}

const clock = new THREE.Clock();
let mapTimer = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  chargingCooldown = Math.max(0, chargingCooldown - dt);
  collisionCooldown = Math.max(0, collisionCooldown - dt);
  const steer = (inputs.right ? 1 : 0) - (inputs.left ? 1 : 0);
  if (inputs.throttle && battery > 0) {
    speed += 28 * dt;
    battery = Math.max(0, battery - dt * (.025 + Math.abs(speed) * .00055));
  }
  else if (inputs.reverse) speed -= 20 * dt;
  else speed *= Math.max(0, 1 - dt * (inputs.brake ? 5.5 : 1.15));
  if (inputs.brake) speed *= Math.max(0, 1 - dt * 3.5);
  speed = THREE.MathUtils.clamp(speed, -17, save.vehicle === "bike" ? 75 : 90);
  playerX += steer * dt * (2.1 + Math.abs(speed) * .075) * (speed < 0 ? -1 : 1);
  playerX = THREE.MathUtils.clamp(playerX, -12.8, 12.8);
  playerZ += speed * dt * .12;
  vehicle.position.set(playerX, 0, playerZ);
  vehicle.rotation.y = THREE.MathUtils.damp(vehicle.rotation.y, steer * .16, 5, dt);
  vehicle.rotation.z = THREE.MathUtils.damp(vehicle.rotation.z, -steer * .08, 4, dt);

  const cameraOffset = topDown ? new THREE.Vector3(0, 30, -12) : new THREE.Vector3(0, 5.2, -10.5);
  const desiredCamera = new THREE.Vector3(playerX, 0, playerZ).add(cameraOffset);
  camera.position.lerp(desiredCamera, 1 - Math.exp(-4.5 * dt));
  const desiredLook = new THREE.Vector3(playerX, topDown ? 0 : 1.15, playerZ + (topDown ? 8 : 7));
  cameraLook.lerp(desiredLook, 1 - Math.exp(-6 * dt));
  camera.lookAt(cameraLook);
  camera.fov = topDown ? 68 : 60;
  camera.updateProjectionMatrix();

  for (const npc of npcCars) {
    npc.position.z += npc.userData.speed * dt;
    if (npc.position.z > playerZ + 95) npc.position.z = playerZ - 280 - Math.random() * 100;
    if (npc.position.z < playerZ - 310) npc.position.z = playerZ + 80 + Math.random() * 100;
    const dx = Math.abs(npc.position.x - playerX), dz = Math.abs(npc.position.z - playerZ);
    if (collisionCooldown <= 0 && dx < 1.45 && dz < 2.2 && Math.abs(speed) > 8) {
      damage();
      collisionCooldown = 2.2;
      speed *= .42;
    }
  }
  if (Math.abs(playerX) > 8.15 && Math.abs(playerX) < 11.5 && Math.abs(speed) > 12 && collisionCooldown <= 0) {
    damage();
    collisionCooldown = 2.2;
    speed *= .62;
  }
  let atCharger = false;
  if (battery < 100) {
    for (const station of chargers) {
      const close = Math.hypot(station.position.x - playerX, station.position.z - playerZ) < 3.2;
      if (close && Math.abs(speed) < 8) {
        atCharger = true;
        battery = Math.min(100, battery + 15 * dt);
        if (chargingCooldown <= 0) {
          setMoney(save.money - 2000);
          chargingCooldown = 8;
        }
        break;
      }
    }
  }
  $("charging").hidden = !atCharger;
  $("charge-cost").textContent = atCharger ? "Phí điện: 2.000 đ / 8 giây" : "";
  if (battery <= 0) rescue();
  updateTrip(dt);
  mapTimer += dt;
  if (mapTimer > .12) { drawMap(); mapTimer = 0; }
  updateHud();
  renderer.render(scene, camera);
}
drawMap();
animate();
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});
