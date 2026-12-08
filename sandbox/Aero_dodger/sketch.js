// =======================================================
// AERO DASH - p5.js Edition (Keyboard, Mouse & Controller)
// =======================================================

let gameState = "START";
let practiceMode = false;

let player = {
  x: 160,
  y: 420,
  size: 36,
  vy: 0,
  rotation: 0,
  gravityDir: 1,
  onGround: false,
  coyoteTimer: 0,
  jumpBufferTimer: 0
};

let scrollX = 0;
let baseSpeed = 6.2;
let floorY = 470;
let ceilingY = 90;
let levelLength = 9500;

let platforms = [];
let spikes = [];
let jumpPads = [];
let portals = [];
let checkpoints = [];
let activeCheckpoint = null;
let particles = [];
let mountains = [];

let prevJumpPressed = false;
let prevPracticePressed = false;
let controllerConnected = false;

function setup() {
  let canvas = createCanvas(800, 600);
  canvas.elt.tabIndex = 0;
  canvas.elt.focus();
  buildWorld();
}

function buildWorld() {
  platforms = [];
  spikes = [];
  jumpPads = [];
  portals = [];
  mountains = [];

  for (let i = 0; i < 25; i++) {
    mountains.push({
      x: i * 450,
      w: random(350, 600),
      h: random(160, 290),
      layer: i % 2
    });
  }

  spikes.push({ x: 650, y: floorY, dir: 1 });
  spikes.push({ x: 1050, y: floorY, dir: 1 });
  spikes.push({ x: 1086, y: floorY, dir: 1 });

  platforms.push({ x: 1450, y: 390, w: 260, h: 28 });
  spikes.push({ x: 1560, y: 390, dir: 1 });

  jumpPads.push({ x: 1920, y: floorY, dir: 1 });
  spikes.push({ x: 2020, y: floorY, dir: 1 });
  spikes.push({ x: 2056, y: floorY, dir: 1 });
  spikes.push({ x: 2092, y: floorY, dir: 1 });

  platforms.push({ x: 2400, y: 400, w: 180, h: 28 });
  platforms.push({ x: 2700, y: 330, w: 220, h: 28 });
  spikes.push({ x: 2790, y: 330, dir: 1 });

  portals.push({ x: 3250, y: ceilingY, h: floorY - ceilingY, toDir: -1 });
  spikes.push({ x: 3650, y: ceilingY, dir: -1 });
  spikes.push({ x: 4050, y: ceilingY, dir: -1 });
  spikes.push({ x: 4086, y: ceilingY, dir: -1 });

  platforms.push({ x: 4450, y: 170, w: 260, h: 28 });
  portals.push({ x: 4950, y: ceilingY, h: floorY - ceilingY, toDir: 1 });

  spikes.push({ x: 5400, y: floorY, dir: 1 });
  jumpPads.push({ x: 5750, y: floorY, dir: 1 });
  platforms.push({ x: 6050, y: 340, w: 300, h: 28 });
  spikes.push({ x: 6180, y: 340, dir: 1 });

  spikes.push({ x: 6700, y: floorY, dir: 1 });
  spikes.push({ x: 6736, y: floorY, dir: 1 });

  platforms.push({ x: 7100, y: 400, w: 200, h: 28 });
  platforms.push({ x: 7420, y: 330, w: 200, h: 28 });
  platforms.push({ x: 7740, y: 260, w: 240, h: 28 });

  spikes.push({ x: 8350, y: floorY, dir: 1 });
  jumpPads.push({ x: 8750, y: floorY, dir: 1 });
}

function resetGame(useCheckpoint = false) {
  particles = [];
  if (useCheckpoint && practiceMode && activeCheckpoint) {
    scrollX = activeCheckpoint.scrollX;
    player.y = activeCheckpoint.y;
    player.vy = 0;
    player.gravityDir = activeCheckpoint.gravityDir;
    player.rotation = 0;
  } else {
    scrollX = 0;
    player.y = floorY - player.size;
    player.vy = 0;
    player.gravityDir = 1;
    player.rotation = 0;
    checkpoints = [];
    activeCheckpoint = null;
  }
  gameState = "PLAYING";
}

function draw() {
  let inputState = readInputs();

  if (inputState.practiceJustPressed) {
    practiceMode = !practiceMode;
    if (!practiceMode) {
      checkpoints = [];
      activeCheckpoint = null;
    }
  }

  drawSkyAndMountains();

  if (gameState === "START") {
    drawWorldGeometry();
    drawPlayer();
    drawOverlay(
      "AERO DASH",
      "Jump: SPACE / W / UP / CLICK / Controller (A)",
      "Practice Checkpoints: P or (Y)  |  Press JUMP to Start",
      "#38BDF8"
    );
    if (inputState.jumpJustPressed) resetGame(false);
  } else if (gameState === "PLAYING") {
    updateGame(inputState);
    drawWorldGeometry();
    drawCheckpoints();
    drawPlayer();
    drawParticles();
    drawHUD();
  } else if (gameState === "GAMEOVER") {
    drawWorldGeometry();
    drawCheckpoints();
    drawParticles();
    let sub =
      practiceMode && activeCheckpoint
        ? "Press JUMP to Respawn at Checkpoint"
        : "Press JUMP or (A) to Retry";
    drawOverlay("CRASHED!", `Progress: ${getProgress()}%`, sub, "#F87171");
    if (inputState.jumpJustPressed) resetGame(true);
  } else if (gameState === "WIN") {
    drawWorldGeometry();
    drawPlayer();
    drawParticles();
    drawOverlay(
      "SECTOR CLEARED!",
      "100% Complete!",
      "Press JUMP or (A) to Play Again",
      "#34D399"
    );
    if (inputState.jumpJustPressed) resetGame(false);
  }

  prevJumpPressed = inputState.jumpHeld;
  prevPracticePressed = inputState.practiceHeld;
}

function updateGame(inputState) {
  scrollX += baseSpeed;

  if (practiceMode && frameCount % 180 === 0 && player.onGround) {
    let cp = { scrollX: scrollX, y: player.y, gravityDir: player.gravityDir };
    checkpoints.push(cp);
    activeCheckpoint = cp;
    triggerRumble(60, 0.2, 0.2);
  }

  player.coyoteTimer = player.onGround ? 7 : max(0, player.coyoteTimer - 1);
  player.jumpBufferTimer = inputState.jumpHeld
    ? 7
    : max(0, player.jumpBufferTimer - 1);

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = -12.6 * player.gravityDir;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    spawnParticles(player.x + 18, player.y + 18, "#38BDF8", 8);
  }

  player.vy = constrain(player.vy + 0.68 * player.gravityDir, -18, 18);
  player.y += player.vy;
  player.onGround = false;

  if (player.y <= ceilingY) {
    player.y = ceilingY;
    player.vy = 0;
    if (player.gravityDir === -1) player.onGround = true;
  }
  if (player.y + player.size >= floorY) {
    player.y = floorY - player.size;
    player.vy = 0;
    if (player.gravityDir === 1) player.onGround = true;
  }

  let worldPlayerX = scrollX + player.x;
  for (let p of platforms) {
    if (worldPlayerX + player.size - 4 > p.x && worldPlayerX + 4 < p.x + p.w) {
      if (
        player.gravityDir === 1 &&
        player.vy >= 0 &&
        player.y + player.size >= p.y &&
        player.y + player.size <= p.y + 20
      ) {
        player.y = p.y - player.size;
        player.vy = 0;
        player.onGround = true;
      } else if (
        player.gravityDir === -1 &&
        player.vy <= 0 &&
        player.y <= p.y + p.h &&
        player.y >= p.y + p.h - 20
      ) {
        player.y = p.y + p.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.y + player.size - 6 > p.y && player.y + 6 < p.y + p.h) {
        crashPlayer();
        return;
      }
    }
  }

  for (let pad of jumpPads) {
    if (
      worldPlayerX + player.size > pad.x &&
      worldPlayerX < pad.x + 36 &&
      abs(player.y + player.size - pad.y) < 16
    ) {
      player.vy = -17.5 * player.gravityDir;
      player.onGround = false;
      spawnParticles(player.x + 18, player.y + player.size, "#FACC15", 14);
      triggerRumble(120, 0.5, 0.5);
    }
  }

  for (let portal of portals) {
    if (
      worldPlayerX + player.size > portal.x &&
      worldPlayerX < portal.x + 28 &&
      player.gravityDir !== portal.toDir
    ) {
      player.gravityDir = portal.toDir;
      player.vy = 2 * player.gravityDir;
      spawnParticles(player.x + 18, player.y + 18, "#C084FC", 18);
      triggerRumble(140, 0.6, 0.3);
    }
  }

  for (let s of spikes) {
    let sx = s.x + 11;
    let sw = 14;
    let sy = s.dir === 1 ? s.y - 22 : s.y + 4;
    let sh = 18;
    if (
      worldPlayerX + player.size - 6 > sx &&
      worldPlayerX + 6 < sx + sw &&
      player.y + player.size - 5 > sy &&
      player.y + 5 < sy + sh
    ) {
      crashPlayer();
      return;
    }
  }

  if (!player.onGround) {
    player.rotation += 0.14 * player.gravityDir;
  } else {
    player.rotation = lerp(
      player.rotation,
      round(player.rotation / HALF_PI) * HALF_PI,
      0.35
    );
  }

  if (player.onGround && frameCount % 3 === 0) {
    spawnParticles(
      player.x,
      player.gravityDir === 1 ? player.y + player.size : player.y,
      "#94A3B8",
      1
    );
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    let pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life -= 0.04;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  if (scrollX >= levelLength) {
    gameState = "WIN";
    spawnParticles(player.x + 18, player.y + 18, "#34D399", 40);
    triggerRumble(300, 0.7, 0.7);
  }
}

function crashPlayer() {
  gameState = "GAMEOVER";
  spawnParticles(player.x + 18, player.y + 18, "#F87171", 35);
  triggerRumble(250, 0.9, 0.9);
}

function drawSkyAndMountains() {
  background(22, 33, 52);
  noStroke();
  fill(251, 191, 36, 35);
  circle(640, 170, 190);
  fill(253, 224, 71, 90);
  circle(640, 170, 95);

  let span = 25 * 450;
  for (let m of mountains) {
    let speedFactor = m.layer === 0 ? 0.15 : 0.3;
    let mx = (m.x - scrollX * speedFactor) % span;
    if (mx < -m.w) mx += span;

    fill(m.layer === 0 ? color(30, 41, 59) : color(15, 23, 42));
    triangle(mx, floorY, mx + m.w / 2, floorY - m.h, mx + m.w, floorY);

    fill(226, 232, 240, m.layer === 0 ? 80 : 130);
    triangle(
      mx + m.w / 2,
      floorY - m.h,
      mx + m.w * 0.38,
      floorY - m.h * 0.72,
      mx + m.w * 0.62,
      floorY - m.h * 0.72
    );
  }
}

function drawWorldGeometry() {
  noStroke();
  fill(15, 23, 42);
  rect(0, 0, width, ceilingY);
  rect(0, floorY, width, height - floorY);

  stroke(56, 189, 248, 120);
  strokeWeight(3);
  line(0, ceilingY, width, ceilingY);
  line(0, floorY, width, floorY);

  stroke(71, 85, 105, 90);
  strokeWeight(1);
  let gridOffset = -(scrollX % 60);
  for (let gx = gridOffset; gx < width; gx += 60) {
    line(gx, floorY, gx - 20, height);
    line(gx, 0, gx - 20, ceilingY);
  }

  for (let p of platforms) {
    let sx = p.x - scrollX;
    if (sx + p.w < -50 || sx > width + 50) continue;
    fill(100, 116, 139);
    noStroke();
    quad(sx, p.y, sx + 10, p.y - 7, sx + p.w + 10, p.y - 7, sx + p.w, p.y);
    fill(51, 65, 85);
    stroke(148, 163, 184);
    strokeWeight(1.5);
    rect(sx, p.y, p.w, p.h, 3);
    noStroke();
    fill(203, 213, 225);
    circle(sx + 8, p.y + 8, 4);
    circle(sx + p.w - 8, p.y + 8, 4);
  }

  for (let pad of jumpPads) {
    let sx = pad.x - scrollX;
    if (sx < -50 || sx > width + 50) continue;
    fill(234, 179, 8);
    stroke(254, 240, 138);
    strokeWeight(2);
    rect(sx, pad.y - 8, 36, 8, 3);
  }

  for (let portal of portals) {
    let sx = portal.x - scrollX;
    if (sx < -50 || sx > width + 50) continue;
    noFill();
    stroke(portal.toDir === -1 ? "#C084FC" : "#34D399");
    strokeWeight(4);
    rect(sx, portal.y + 6, 26, portal.h - 12, 12);
  }

  for (let s of spikes) {
    let sx = s.x - scrollX;
    if (sx < -50 || sx > width + 50) continue;
    let tipY = s.dir === 1 ? s.y - 34 : s.y + 34;
    noStroke();
    fill(226, 232, 240);
    triangle(sx, s.y, sx + 18, tipY, sx + 18, s.y);
    fill(100, 116, 139);
    triangle(sx + 18, tipY, sx + 36, s.y, sx + 18, s.y);
    fill(239, 68, 68);
    triangle(sx + 13, s.y - 10 * s.dir, sx + 18, tipY, sx + 23, s.y - 10 * s.dir);
  }

  let finishX = levelLength - scrollX;
  if (finishX < width + 100) {
    stroke(52, 211, 153);
    strokeWeight(5);
    line(finishX, ceilingY, finishX, floorY);
  }
}

function drawCheckpoints() {
  if (!practiceMode) return;
  for (let cp of checkpoints) {
    let sx = cp.scrollX - scrollX + player.x + 18;
    if (sx < -20 || sx > width + 20) continue;
    fill(16, 185, 129);
    noStroke();
    triangle(sx, cp.y, sx + 16, cp.y + 8, sx, cp.y + 16);
    stroke(209, 250, 229);
    strokeWeight(2);
    line(sx, cp.y, sx, cp.y + 32);
  }
}

function drawPlayer() {
  push();
  translate(player.x + 18, player.y + 18);
  rotate(player.rotation);
  rectMode(CENTER);
  fill(30, 41, 59);
  stroke(56, 189, 248);
  strokeWeight(2.5);
  rect(0, 0, player.size, player.size, 6);
  fill(56, 189, 248);
  noStroke();
  rect(0, 0, 16, 16, 3);
  pop();
}

function drawParticles() {
  noStroke();
  for (let pt of particles) {
    let c = color(pt.col);
    c.setAlpha(pt.life * 255);
    fill(c);
    circle(pt.x, pt.y, pt.size);
  }
}

function drawHUD() {
  let prog = getProgress();
  fill(15, 23, 42, 180);
  noStroke();
  rect(200, 22, 400, 14, 7);

  fill(practiceMode ? "#34D399" : "#38BDF8");
  rect(200, 22, 400 * (prog / 100), 14, 7);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(13);
  text(`${prog}%`, width / 2, 29);

  textAlign(LEFT, CENTER);
  textSize(12);
  fill(practiceMode ? "#34D399" : "#94A3B8");
  text(practiceMode ? "PRACTICE ON (P)" : "PRACTICE OFF (P)", 20, 29);

  textAlign(RIGHT, CENTER);
  fill(controllerConnected ? "#34D399" : "#94A3B8");
  text(controllerConnected ? "CONTROLLER READY" : "KEYBOARD / MOUSE", width - 20, 29);
}

function drawOverlay(title, subtitle, promptText, accentHex) {
  fill(15, 23, 42, 195);
  noStroke();
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  fill(accentHex);
  textSize(46);
  textStyle(BOLD);
  text(title, width / 2, height / 2 - 55);

  textStyle(NORMAL);
  fill(226, 232, 240);
  textSize(20);
  text(subtitle, width / 2, height / 2 + 5);

  fill(148, 163, 184);
  textSize(16);
  text(promptText, width / 2, height / 2 + 50);

  if (controllerConnected) {
    fill("#34D399");
    textSize(14);
    text("Gamepad Connected & Active", width / 2, height / 2 + 90);
  }
}

function readInputs() {
  let kbJump =
    keyIsDown(32) || keyIsDown(87) || keyIsDown(UP_ARROW) || mouseIsPressed;
  let kbPractice = keyIsDown(80);

  let gpJump = false;
  let gpPractice = false;
  controllerConnected = false;

  if (navigator.getGamepads) {
    let pads = navigator.getGamepads();
    for (let gp of pads) {
      if (gp && gp.connected) {
        controllerConnected = true;
        if (
          (gp.buttons[0] && gp.buttons[0].pressed) ||
          (gp.buttons[5] && gp.buttons[5].pressed) ||
          (gp.buttons[7] && gp.buttons[7].pressed) ||
          (gp.buttons[12] && gp.buttons[12].pressed) ||
          (gp.axes[1] !== undefined && gp.axes[1] < -0.5)
        ) {
          gpJump = true;
        }
        if (
          (gp.buttons[3] && gp.buttons[3].pressed) ||
          (gp.buttons[8] && gp.buttons[8].pressed)
        ) {
          gpPractice = true;
        }
      }
    }
  }

  let jumpHeld = kbJump || gpJump;
  let practiceHeld = kbPractice || gpPractice;

  return {
    jumpHeld,
    jumpJustPressed: jumpHeld && !prevJumpPressed,
    practiceHeld,
    practiceJustPressed: practiceHeld && !prevPracticePressed
  };
}

function triggerRumble(durationMs, weak, strong) {
  if (!navigator.getGamepads) return;
  let pads = navigator.getGamepads();
  for (let gp of pads) {
    if (gp && gp.connected && gp.vibrationActuator) {
      gp.vibrationActuator.playEffect("dual-rumble", {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: weak,
        strongMagnitude: strong
      });
    }
  }
}

function spawnParticles(x, y, col, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: random(-4, 4),
      vy: random(-4, 4),
      size: random(3, 7),
      col: col,
      life: 1.0
    });
  }
}

function getProgress() {
  return constrain(floor((scrollX / levelLength) * 100), 0, 100);
} 