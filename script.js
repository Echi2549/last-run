const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status');
const W = canvas.width, H = canvas.height;
let speed = 500;    // พิกเซลต่อวินาที เพิ่มตามระยะทาง
const img = {};
let offset = 0;     // ระยะที่วิ่งไปแล้ว (พิกเซล)

function load([name, src]) {
  return new Promise((resolve, reject) => {
    img[name] = new Image();
    img[name].onload = resolve;
    img[name].onerror = () => reject(src);
    img[name].src = src;
  });
}

// วาดฉากสลับ ปกติ / กลับด้าน / ปกติ เพื่อไม่ให้เห็นรอยต่อ
function drawBackground(offset) {
  const start = -(offset % (W * 2));
  for (let i = 0; i < 3; i++) {
    const x = Math.round(start + i * W);
    ctx.save();
    if (i % 2) { ctx.translate(x + W, 0); ctx.scale(-1, 1); }
    else ctx.translate(x, 0);
    ctx.drawImage(img.bg, 0, 0, W, H);
    ctx.restore();
  }
}

// ----- ตัวละคร -----
const PLAYER_X = 360;   // ตำแหน่งจุดยึดแนวนอน
const GROUND = 690;     // แนวเท้าบนถนน
const JUMP_SPEED = 1100, GRAVITY = 2800;
const SLIDE_TIME = 0.7, SLIDE_EDGE = 0.12; // ท่าย่อและท่าลุก
const player = {};
let downHeld = false;

function resetPlayer() {
  Object.assign(player, { state: 'run', t: 0, y: 0, vy: 0, slideLeft: 0 });
}
function setState(state) { player.state = state; player.t = 0; }

function jump() {
  if (player.state !== 'run' || player.y !== 0) return; // กระโดดได้เฉพาะตอนวิ่งบนพื้น
  player.vy = -JUMP_SPEED;
  setState('jump');
}
function slide() {
  if (player.state !== 'run') return;
  player.slideLeft = SLIDE_TIME;
  setState('slide');
}
function die() { if (player.state !== 'death') setState('death'); }

function updatePlayer(dt) {
  player.t += dt;
  if (player.y < 0 || player.vy < 0) {
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= 0) {
      player.y = player.vy = 0;
      if (player.state === 'jump') setState('run');
    }
  }
  if (player.state === 'slide') {
    player.slideLeft -= dt;
    if (downHeld || underBeam()) player.slideLeft = Math.max(player.slideLeft, SLIDE_EDGE + 0.01);
    if (player.slideLeft <= 0) setState('run');
  }
}

// กรอบชนของผู้เล่น เปลี่ยนตามท่า
function playerBox() {
  const feet = GROUND + player.y;
  if (player.state === 'slide') return [PLAYER_X - 40, feet - 120, PLAYER_X + 55, feet];
  if (player.state === 'jump') return [PLAYER_X - 30, feet - 150, PLAYER_X + 30, feet - 10];
  return [PLAYER_X - 30, feet - 160, PLAYER_X + 30, feet];
}

// ลำดับเฟรมของท่าปัจจุบัน (เริ่มนับที่ 0)
function frameIndex() {
  const { state, t, vy, slideLeft } = player;
  if (state === 'run') return Math.floor(t * 12) % 6;
  if (state === 'jump') return vy < -350 ? 0 : vy <= 350 ? 1 : 2;
  if (state === 'slide') return t < SLIDE_EDGE ? 0 : slideLeft <= SLIDE_EDGE ? 2 : 1;
  return Math.min(Math.floor(t / 0.18), 2); // ตาย: ค้างเฟรมสุดท้าย
}

// ขอบล่างของเฟรมคือเท้า ส่วนจุดยึด X กันตัวสั่น
function drawPlayer() {
  const [x, y, w, h, anchor] = SPRITES.player[player.state][frameIndex()];
  ctx.drawImage(img.player, x, y, w, h,
    PLAYER_X - anchor, Math.round(GROUND + player.y - h), w, h);
}

window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'ArrowDown') downHeld = true;
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp') jump();
  if (e.code === 'ArrowDown') slide();
  if (e.code === 'KeyK') die();         // ปุ่มทดสอบชั่วคราว
  if (e.code === 'KeyR') resetGame();   // ปุ่มทดสอบชั่วคราว
  if (e.code === 'KeyM') monster.gap -= 60; // ปุ่มทดสอบ ดึง Monster เข้าใกล้
  if (e.code === 'KeyH') showBoxes = !showBoxes;
  const n = /^Digit([0-6])$/.exec(e.code); // 1-6 เลือกชนิด, 0 สุ่ม
  if (n) { onlyType = n[1] === '0' ? null : Number(n[1]) - 1; resetGame(); }
});
window.addEventListener('keyup', e => { if (e.code === 'ArrowDown') downHeld = false; });
window.addEventListener('blur', () => { downHeld = false; });
function resetGame() {
  resetPlayer(); resetObstacles(); resetChase();
  offset = 0; speed = 500;
}
resetGame();

let last = 0;
function step(dt) {
  updatePlayer(dt);
  updateMonster(dt);
  if (player.state === 'death') return; // ตายแล้วฉากและตัวนับหยุด
  speed = Math.min(750, 500 + meters() * 0.25);
  offset += speed * dt;
  updateObstacles(dt);
  updateCoins(dt);
  if (hitsObstacle(playerBox())) die();
}
function render() {
  drawBackground(offset);
  drawObstacles();
  drawCoins();
  drawMonster();
  drawPlayer();
  if (showBoxes) drawBoxes(playerBox());
  drawHud();
}
function loop(time) {
  const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
  last = time;
  step(dt);
  render();
  requestAnimationFrame(loop);
}

Promise.all(Object.entries(IMAGES).map(load))
  .then(() => {
    statusText.textContent = 'Space หรือ ↑ กระโดด, ↓ สไลด์, R เริ่มใหม่, 1–6 เลือกสิ่งกีดขวาง, 0 สุ่ม, H กรอบชน, M ดึง Monster';
    requestAnimationFrame(loop);
  })
  .catch(src => { statusText.textContent = 'ไม่พบไฟล์: ' + src; });
