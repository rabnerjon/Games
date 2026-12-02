// hub.js — the walkable BYU campus.
// The map is a grid of 32-pixel tiles (30 wide, 19 tall). Buildings are rectangles of
// tiles; each class has a door tile. Walk onto a door to open that class's game.
window.CQ = window.CQ || {};

(function (CQ) {
  const hub = (CQ.hub = {});

  // ---------------------------------------------------------------------------
  // THE MAP (all positions are in tiles, not pixels)
  // ---------------------------------------------------------------------------
  hub.MAP = {
    cols: 30, rows: 19, tile: 32,
    spawn: { x: 15, y: 17 },
    mountainRows: 4, // rows 0–3 are Y Mountain (you can't walk there…)
    yPath: [{ x: 15, y: 3 }, { x: 15, y: 2 }], // …except this trail, once all classes are passed
    yTile: { x: 15, y: 2 },
    buildings: [
      { name: 'TMCB', full: 'Talmage Building', x: 3, y: 6, w: 8, h: 4, color: '#C9A27E', roof: '#8C6A4F' },
      { name: 'Kimball Tower', full: 'Spencer W. Kimball Tower', x: 18, y: 4, w: 4, h: 7, color: '#E2DDD2', roof: '#9C968A' },
      { name: 'EB', full: 'Engineering Building', x: 24, y: 6, w: 5, h: 4, color: '#8FB8D8', roof: '#4F7A9C' },
      { name: 'JSB', full: 'Joseph Smith Building', x: 3, y: 14, w: 8, h: 4, color: '#B9855C', roof: '#7E5638' }
    ],
    doors: [
      { id: 'calc', x: 5, y: 9, label: 'Math 112' },
      { id: 'cs', x: 9, y: 9, label: 'Intro to CS' },
      { id: 'ah', x: 20, y: 10, label: 'American Heritage' },
      { id: 'cyber', x: 26, y: 9, label: 'Cybersecurity' },
      { id: 'gospel', x: 7, y: 14, label: 'Jesus Christ & His Everlasting Gospel' }
    ],
    trees: [[1, 6], [1, 14], [1, 17], [13, 16], [21, 14], [23, 16], [27, 13], [28, 17], [12, 5], [26, 4], [7, 4], [18, 16]]
  };

  // Paths are just decoration (you can walk on grass too).
  function isPath(x, y) {
    if (y === 11 || y === 12) return x >= 1 && x <= 28;          // main walkway
    if (x === 15 && y >= 4) return true;                          // north–south walkway
    if (y === 10 && (x === 5 || x === 9 || x === 26)) return true; // little paths to doors
    if (y === 13 && x === 7) return true;
    return false;
  }

  function buildingAt(x, y) {
    return hub.MAP.buildings.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || null;
  }

  hub.doorAt = function (x, y) {
    const d = hub.MAP.doors.find((door) => door.x === x && door.y === y);
    return d ? d.id : null;
  };

  hub.isYTile = function (x, y) { return x === hub.MAP.yTile.x && y === hub.MAP.yTile.y; };

  function onYPath(x, y) { return hub.MAP.yPath.some((p) => p.x === x && p.y === y); }

  // Can the player NOT stand on this tile?
  hub.isBlocked = function (x, y, state) {
    const M = hub.MAP;
    if (x < 0 || y < 0 || x >= M.cols || y >= M.rows) return true;
    if (y < M.mountainRows) return !(onYPath(x, y) && CQ.allPassed(state));
    if (M.trees.some((t) => t[0] === x && t[1] === y)) return true;
    if (hub.doorAt(x, y)) return false;
    return buildingAt(x, y) !== null;
  };

  // Is there a walkable route from one tile to another? (breadth-first search)
  hub.reachable = function (from, to, state) {
    if (hub.isBlocked(to.x, to.y, state)) return false;
    const seen = {};
    const queue = [[from.x, from.y]];
    seen[from.x + ',' + from.y] = true;
    while (queue.length) {
      const [x, y] = queue.shift();
      if (x === to.x && y === to.y) return true;
      // Doors are destinations, not hallways — don't walk *through* a building.
      if (hub.doorAt(x, y) && !(x === from.x && y === from.y)) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
        if (!seen[key] && !hub.isBlocked(nx, ny, state)) { seen[key] = true; queue.push([nx, ny]); }
      });
    }
    return false;
  };

  // ---------------------------------------------------------------------------
  // KEYBOARD — remember which movement keys are held down.
  // ---------------------------------------------------------------------------
  const MOVE_KEYS = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0]
  };
  let held = [];
  let tapped = null; // a quick tap still moves one tile, even if released before the next frame

  window.addEventListener('keydown', function (e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (!MOVE_KEYS[e.key]) return;
    if (held.indexOf(e.key) === -1) held.push(e.key);
    if (!e.repeat) tapped = e.key;
    if (e.key.indexOf('Arrow') === 0 && e.preventDefault) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { held = held.filter((k) => k !== e.key); });
  window.addEventListener('blur', function () { hub.clearKeys(); });

  hub.heldKeys = function () { return held.slice(); };
  hub.clearKeys = function () { held = []; tapped = null; };

  // ---------------------------------------------------------------------------
  // GAME LOOP AND DRAWING
  // ---------------------------------------------------------------------------
  const STEP_MS = 125;  // time to walk one tile
  let canvas, g;
  const player = { x: 15, y: 17, fromX: 15, fromY: 17, t: 1, facing: 1 };
  let lastStep = 0;

  hub.init = function (cnv) {
    canvas = cnv;
    g = canvas.getContext('2d');
    player.x = player.fromX = hub.MAP.spawn.x;
    player.y = player.fromY = hub.MAP.spawn.y;
    fit();
    window.addEventListener('resize', fit);
    CQ.onProgress(updateHud);
    requestAnimationFrame(loop);
  };

  // Scale the canvas to fill the window but keep its shape.
  function fit() {
    const W = hub.MAP.cols * hub.MAP.tile, H = hub.MAP.rows * hub.MAP.tile;
    const scale = Math.min((window.innerWidth - 24) / W, (window.innerHeight - 70) / H);
    canvas.style.width = Math.floor(W * scale) + 'px';
    canvas.style.height = Math.floor(H * scale) + 'px';
    canvas.style.marginTop = '40px';
  }

  function updateHud(state) {
    const n = CQ.GAME_IDS.filter((id) => state.passed[id]).length;
    const el = document.getElementById('hud-text');
    if (el) el.textContent = 'Classes passed: ' + n + '/5 · Score: ' + CQ.totalScore(state) + (n === 5 ? ' · Climb to the Y! ⛰️' : '');
  }

  function loop(now) {
    if (!CQ.isOverlayOpen()) tryMove(now);
    player.t = Math.min(1, player.t + 1 / (STEP_MS / 16.7));
    draw(now);
    requestAnimationFrame(loop);
  }

  function tryMove(now) {
    const key = held.length ? held[held.length - 1] : tapped; // newest key wins
    if (!key || player.t < 1 || now - lastStep < STEP_MS) return;
    tapped = null;
    const dir = MOVE_KEYS[key];
    const nx = player.x + dir[0], ny = player.y + dir[1];
    if (dir[0]) player.facing = dir[0];
    if (hub.isBlocked(nx, ny, CQ.state)) return;
    player.fromX = player.x; player.fromY = player.y;
    player.x = nx; player.y = ny; player.t = 0; lastStep = now;
    CQ.audio.play('step');

    const door = hub.doorAt(nx, ny);
    if (door) {
      CQ.audio.play('door');
      // Step back off the door so closing the game doesn't instantly reopen it.
      player.x = player.fromX; player.y = player.fromY; player.t = 1;
      CQ.openGame(door);
    } else if (hub.isYTile(nx, ny)) {
      player.x = player.fromX; player.y = player.fromY; player.t = 1;
      CQ.openEnd();
    }
  }

  // ---- drawing helpers ----
  const T = hub.MAP.tile;

  function draw(now) {
    const M = hub.MAP, st = CQ.state;
    g.clearRect(0, 0, canvas.width, canvas.height);

    // Grass with a soft checker pattern.
    for (let y = 0; y < M.rows; y++) {
      for (let x = 0; x < M.cols; x++) {
        g.fillStyle = (x + y) % 2 ? '#74C24E' : '#6DB947';
        g.fillRect(x * T, y * T, T, T);
        if (isPath(x, y)) {
          g.fillStyle = '#E8DCC0';
          g.fillRect(x * T, y * T, T, T);
          g.fillStyle = 'rgba(0,0,0,0.04)';
          g.fillRect(x * T, y * T + T - 3, T, 3);
        }
      }
    }

    drawMountain(now, st);
    M.trees.forEach((t) => drawTree(t[0], t[1]));
    M.buildings.forEach((b) => drawBuilding(b, st, now));
    const pos = drawPlayer(now);

    // A friendly hint floating above the player until the first class is passed.
    if (!CQ.GAME_IDS.some((id) => st.passed[id])) {
      bubble('Walk into a door to start a class!', pos.x, pos.y - 20);
    }
  }

  function drawMountain(now, st) {
    const M = hub.MAP, h = M.mountainRows * T;
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#7A8B99');
    grad.addColorStop(1, '#5E7F52');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, h);
    // A bumpy ridge line across the top of the map.
    for (let x = 0; x <= M.cols * T; x += 40) g.lineTo(x, 18 + 14 * Math.sin(x / 90) + 8 * Math.sin(x / 33));
    g.lineTo(M.cols * T, h);
    g.closePath();
    g.fill();

    // The big white Y.
    const cx = (M.yTile.x + 0.5) * T, top = 14;
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 11;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - 26, top); g.lineTo(cx, top + 30);
    g.moveTo(cx + 26, top); g.lineTo(cx, top + 30);
    g.moveTo(cx, top + 30); g.lineTo(cx, top + 58);
    g.stroke();

    // The trail to the Y glows gold once every class is passed.
    if (CQ.allPassed(st)) {
      const pulse = 0.55 + 0.45 * Math.sin(now / 250);
      M.yPath.forEach((p) => {
        g.fillStyle = 'rgba(255,184,28,' + (0.55 + 0.35 * pulse) + ')';
        g.fillRect(p.x * T + 4, p.y * T + 2, T - 8, T - 4);
      });
      bubble('Finish the semester! ⭐', cx, M.yTile.y * T - 4);
    }
  }

  function drawTree(x, y) {
    const cx = (x + 0.5) * T, cy = (y + 0.5) * T;
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.beginPath(); g.ellipse(cx, cy + 12, 12, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7A5230';
    g.fillRect(cx - 3, cy + 2, 6, 10);
    g.fillStyle = '#2F8F3A';
    g.beginPath(); g.arc(cx, cy - 2, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3FA84A';
    g.beginPath(); g.arc(cx - 4, cy - 6, 7, 0, Math.PI * 2); g.fill();
  }

  function drawBuilding(b, st, now) {
    const px = b.x * T, py = b.y * T, pw = b.w * T, ph = b.h * T;
    const doors = hub.MAP.doors.filter((d) => buildingAt(d.x, d.y) === b);
    const allDone = doors.every((d) => st.passed[d.id]);

    // Glow when every class in this building is passed.
    if (allDone) {
      g.save();
      g.shadowColor = '#FFB81C';
      g.shadowBlur = 18 + 6 * Math.sin(now / 300);
      g.fillStyle = '#FFB81C';
      roundRect(px - 3, py - 3, pw + 6, ph + 6, 10); g.fill();
      g.restore();
    }

    // Shadow, walls, roof.
    g.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(px + 5, py + 7, pw, ph, 8); g.fill();
    g.fillStyle = b.color;
    roundRect(px, py, pw, ph, 8); g.fill();
    g.fillStyle = b.roof;
    roundRect(px, py, pw, 14, 8); g.fill();

    // Windows.
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let wy = py + 22; wy < py + ph - 40; wy += 20) {
      for (let wx = px + 10; wx < px + pw - 14; wx += 18) g.fillRect(wx, wy, 10, 11);
    }

    // Building name sign (near the bottom if the door is on the top edge, so they don't overlap).
    const doorOnTop = doors.some((d) => d.y === b.y);
    const signY = doorOnTop ? py + ph - 30 : py + 18;
    g.font = 'bold 15px "Trebuchet MS", sans-serif';
    const nameW = g.measureText(b.name).width + 16;
    g.fillStyle = '#002E5D';
    roundRect(px + pw / 2 - nameW / 2, signY, nameW, 22, 6); g.fill();
    g.fillStyle = '#FFFFFF';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.name, px + pw / 2, signY + 11);

    doors.forEach((d) => drawDoor(d, st, now, b));
  }

  function drawDoor(d, st, now, b) {
    const top = b.y * T === d.y * T; // door on the top edge (JSB) vs the bottom edge
    const dx = d.x * T, dy = d.y * T;
    // The door itself.
    g.fillStyle = '#5A3A22';
    if (top) roundRect(dx + 6, dy, T - 12, 22, 4); else roundRect(dx + 6, dy + T - 26, T - 12, 26, 4);
    g.fill();
    g.fillStyle = '#FFB81C';
    g.beginPath(); g.arc(dx + T - 11, top ? dy + 12 : dy + T - 12, 2, 0, Math.PI * 2); g.fill();

    // A label for the class (short version of long names so it fits).
    const short = d.id === 'gospel' ? 'Everlasting Gospel' : d.label;
    g.font = 'bold 11px "Trebuchet MS", sans-serif';
    const w = g.measureText(short).width + 10;
    const ly = top ? dy + 26 : dy + T - 42;
    g.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(dx + T / 2 - w / 2, ly, w, 15, 4); g.fill();
    g.fillStyle = '#002E5D';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(short, dx + T / 2, ly + 8);

    // Gold star once passed; a gentle bounce arrow if not.
    if (st.passed[d.id]) {
      star(dx + T / 2, ly - 12 + Math.sin(now / 250 + d.x) * 2, 10, '#FFB81C');
    } else {
      const bob = Math.sin(now / 200 + d.x) * 3;
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      const ay = top ? dy - 10 + bob : dy + T + 12 + bob;
      g.moveTo(dx + T / 2, top ? ay + 8 : ay - 8);
      g.lineTo(dx + T / 2 - 6, ay); g.lineTo(dx + T / 2 + 6, ay);
      g.closePath(); g.fill();
    }
  }

  function drawPlayer(now) {
    // Slide smoothly between tiles.
    const ease = player.t * (2 - player.t);
    const fx = player.fromX + (player.x - player.fromX) * ease;
    const fy = player.fromY + (player.y - player.fromY) * ease;
    const cx = (fx + 0.5) * T, cy = (fy + 0.5) * T;
    const walking = held.length && !CQ.isOverlayOpen();
    const bob = walking ? Math.abs(Math.sin(now / 70)) * 3 : Math.sin(now / 400) * 1;

    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.beginPath(); g.ellipse(cx, cy + 13, 11, 4, 0, 0, Math.PI * 2); g.fill();

    const y = cy - bob;
    // Ears
    g.fillStyle = '#C8873E';
    g.beginPath(); g.arc(cx - 10, y - 10, 5, 0, Math.PI * 2); g.arc(cx + 10, y - 10, 5, 0, Math.PI * 2); g.fill();
    // Head
    g.beginPath(); g.arc(cx, y, 14, 0, Math.PI * 2); g.fill();
    // Muzzle
    g.fillStyle = '#F6E3C6';
    g.beginPath(); g.ellipse(cx + player.facing * 2, y + 5, 8, 6, 0, 0, Math.PI * 2); g.fill();
    // Eyes and nose
    g.fillStyle = '#1B2430';
    g.beginPath();
    g.arc(cx - 5 + player.facing * 2, y - 3, 2.2, 0, Math.PI * 2);
    g.arc(cx + 5 + player.facing * 2, y - 3, 2.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7A3E2A';
    g.beginPath(); g.arc(cx + player.facing * 2, y + 3, 2.4, 0, Math.PI * 2); g.fill();
    // A little navy BYU cap brim
    g.fillStyle = '#002E5D';
    g.beginPath(); g.ellipse(cx, y - 12, 9, 4, 0, Math.PI, 0); g.fill();
    return { x: cx, y: y - 14 };
  }

  // Where the player is standing (in tiles) — handy for debugging in the console.
  hub.playerTile = function () { return { x: player.x, y: player.y }; };

  function bubble(text, x, y) {
    g.font = 'bold 13px "Trebuchet MS", sans-serif';
    const w = g.measureText(text).width + 16;
    g.fillStyle = 'rgba(255,255,255,0.95)';
    roundRect(x - w / 2, y - 22, w, 22, 8); g.fill();
    g.fillStyle = '#002E5D';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, x, y - 11);
  }

  function star(x, y, r, color) {
    g.fillStyle = color;
    g.strokeStyle = '#C98A00';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    g.closePath(); g.fill(); g.stroke();
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
})(window.CQ);
