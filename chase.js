// ----- เหรียญ Monster และตัวนับ -----
const COIN_SCALE = 0.22, COIN_PUSH = 10;            // เก็บ 1 เหรียญ ดัน Monster ถอย 10 px
const MON_START = 270, MON_CATCH = 80, MON_STOP = 150; // ระยะจากผู้เล่นถึงตา Monster
let coins = [], coinCount = 0, coinTime = 0;
const monster = { gap: MON_START, t: 0 };

const meters = () => Math.floor(offset / 50);
const score = () => coinCount * 10 + meters();
function resetChase() {
  coins = []; coinCount = 0; coinTime = 0;
  monster.gap = MON_START; monster.t = 0;
}

// วางเหรียญกลางช่องว่างหลังสิ่งกีดขวาง จึงไม่ซ้อนกัน
function spawnCoins(from, gap) {
  if (Math.random() < 0.2) return;
  const high = gap > speed * 1.6 && Math.random() < 0.7; // แถวสูงต้องกระโดดเก็บ
  (high ? [210, 250, 250, 210] : [60, 60, 60, 60]).forEach((h, i) =>
    coins.push({ x: from + gap / 2 + (i - 1.5) * 65, y: GROUND - h }));
}
const coinBox = c => [c.x - 22, c.y - 22, c.x + 22, c.y + 22];

function updateCoins(dt) {
  coinTime += dt;
  const box = playerBox();
  coins = coins.filter(c => {
    c.x -= speed * dt;
    if (!overlap(box, coinBox(c))) return c.x > -30;
    coinCount++;
    monster.gap = Math.min(MON_START, monster.gap + COIN_PUSH);
    return false; // เอาออกทันที เก็บซ้ำไม่ได้
  });
}

function updateMonster(dt) {
  monster.t += dt;
  if (player.state === 'death') { // วิ่งเข้าหาร่างผู้เล่นแล้วหยุด
    if (monster.gap > MON_STOP) monster.gap = Math.max(MON_STOP, monster.gap - 220 * dt);
    return;
  }
  monster.gap -= Math.min(14, 5 + meters() * 0.006) * dt; // ยิ่งไกลยิ่งไล่เร็ว
  if (monster.gap <= MON_CATCH) die();
}

function drawCoins() {
  const [x, y, w, h] = SPRITES.coins[Math.floor(coinTime * 10) % 6];
  const cw = w * COIN_SCALE, ch = h * COIN_SCALE;
  for (const c of coins) ctx.drawImage(img.coins, x, y, w, h, c.x - cw / 2, c.y - ch / 2, cw, ch);
}

function drawMonster() {
  const idle = player.state === 'death' && monster.gap <= MON_STOP;
  const [x, y, w, h, eye] = idle
    ? SPRITES.monster.stand[[0, 1, 2, 1][Math.floor(monster.t * 3) % 4]]
    : SPRITES.monster.run[[0, 1, 2, 4, 5][Math.floor(monster.t * 10) % 5]];
  const s = idle ? 0.75 : 1;
  ctx.save();
  ctx.shadowColor = 'rgba(130, 255, 235, 0.8)';
  ctx.shadowBlur = 14;
  ctx.drawImage(img.monster, x, y, w, h,
    PLAYER_X - monster.gap - eye * s, GROUND - h * s, w * s, h * s);
  ctx.restore();
}

function drawHud() {
  ctx.fillStyle = 'rgba(10, 13, 20, 0.75)';
  ctx.fillRect(20, 20, 290, 132);
  ctx.fillStyle = '#f2f4f8';
  ctx.font = '28px system-ui, sans-serif';
  [`คะแนน ${score()}`, `เหรียญ ${coinCount}`, `ระยะทาง ${meters()} ม.`]
    .forEach((text, i) => ctx.fillText(text, 40, 62 + i * 38));
}
