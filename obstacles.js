// ----- สิ่งกีดขวาง -----
const BEAM = 5; // ชนิด 0-4 คือภาพสิ่งกีดขวาง, 5 คือคานเหล็ก
const BEAM_W = 200, BEAM_BOTTOM = 145, BEAM_TOP = 270; // ความสูงจากพื้น
let obstacles = [], nextGap = 0, onlyType = null, showBoxes = false;

function widthOf(type) {
  return type === BEAM ? BEAM_W : SPRITES.obstacles[type][2] * OBSTACLE_SCALE[type];
}
function spawn(type, x = W) { obstacles.push({ type, x }); }
function resetObstacles() { obstacles = []; nextGap = 0; }

function updateObstacles(dt) {
  for (const o of obstacles) o.x -= speed * dt;
  obstacles = obstacles.filter(o => o.x + widthOf(o.type) > 0);
  const last = obstacles[obstacles.length - 1];
  if (!last || last.x + widthOf(last.type) < W - nextGap) {
    const type = onlyType ?? (Math.random() < 0.25 ? BEAM : Math.floor(Math.random() * 5));
    spawn(type);
    nextGap = speed * (1.1 + Math.random() * 0.9); // เว้นอย่างน้อย 1.1 วินาที
    spawnCoins(W + widthOf(type), nextGap);
  }
}

function boxesOf(o) {
  if (o.type === BEAM) return [[o.x, GROUND - BEAM_TOP, o.x + BEAM_W, GROUND - BEAM_BOTTOM]];
  const s = OBSTACLE_SCALE[o.type], top = GROUND - SPRITES.obstacles[o.type][3] * s;
  return OBSTACLE_HITBOXES[o.type].map(([l, t, r, b]) =>
    [o.x + l * s, top + t * s, o.x + r * s, top + b * s]);
}
const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const hitsObstacle = box => obstacles.some(o => boxesOf(o).some(b => overlap(box, b)));
// ยังอยู่ใต้คานหรือไม่ (ใช้ค้างท่าสไลด์)
const underBeam = () => obstacles.some(o =>
  o.type === BEAM && o.x < PLAYER_X + 90 && o.x + BEAM_W > PLAYER_X - 70);

function drawBeam(x) {
  const top = GROUND - BEAM_TOP, h = BEAM_TOP - BEAM_BOTTOM;
  ctx.strokeStyle = '#8b929c';
  ctx.lineWidth = 4;
  for (const cx of [x + 30, x + BEAM_W - 30])
    for (let y = -6; y < top; y += 18) {
      ctx.beginPath(); ctx.ellipse(cx, y + 9, 6, 11, 0, 0, Math.PI * 2); ctx.stroke();
    }
  for (let i = 0; i < 3; i++) { // คานรูปตัว I ซ้อนสามชั้น
    const y = top + i * h / 3;
    ctx.fillStyle = '#3b3f47'; ctx.fillRect(x, y, BEAM_W, h / 3);
    ctx.fillStyle = '#7d5341'; ctx.fillRect(x, y, BEAM_W, 9); ctx.fillRect(x, y + h / 3 - 9, BEAM_W, 9);
    ctx.fillStyle = '#b5bac2'; ctx.fillRect(x, y, BEAM_W, 2);
  }
  for (let i = 0; i < 10; i++) { // แถบเตือนที่ขอบล่าง
    ctx.fillStyle = i % 2 ? '#15171b' : '#e0b32e';
    ctx.fillRect(x + i * BEAM_W / 10, GROUND - BEAM_BOTTOM - 10, BEAM_W / 10, 10);
  }
}

function drawObstacles() {
  for (const o of obstacles) {
    if (o.type === BEAM) { drawBeam(o.x); continue; }
    const [x, y, w, h] = SPRITES.obstacles[o.type], s = OBSTACLE_SCALE[o.type];
    ctx.drawImage(img.obstacles, x, y, w, h, o.x, GROUND - h * s, w * s, h * s);
  }
}
function drawBoxes(playerBox) {
  ctx.lineWidth = 2;
  for (const [color, list] of [['#f55', obstacles.flatMap(boxesOf)], ['#5f8', [playerBox]]]) {
    ctx.strokeStyle = color;
    for (const [a, b, c, d] of list) ctx.strokeRect(a, b, c - a, d - b);
  }
}
