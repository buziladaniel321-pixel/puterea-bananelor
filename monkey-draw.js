// =========================================================
// Maimuța fugară: desenele (fundal, maimuță, fermier, obstacole).
// Logica jocului e în monkey-run.js.
// =========================================================

const FUR = "#7a4a22";
const FACE = "#f2cf9b";
const DARK = "#2e1f12";
const PALM_SPACING = 260;

// ---------- Fundalul: cer, dealuri, palmieri, pământ ----------
// Straturile din spate se mișcă mai încet: așa pare că are adâncime
function drawScene(ctx, scroll, width, height, groundY) {
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#ffd9a8");
  sky.addColorStop(1, "#fff3d6");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(246, 199, 68, 0.45)"; // soarele
  ctx.beginPath();
  ctx.arc(width - 110, 70, 44, 0, Math.PI * 2);
  ctx.fill();

  drawHills(ctx, scroll * 0.15, width, groundY, 70, "#f3c98b", 0.006);
  drawHills(ctx, scroll * 0.35, width, groundY, 40, "#c9d98f", 0.011);
  drawPalms(ctx, scroll * 0.55, width, groundY);

  ctx.fillStyle = "#8fbf5a"; // iarba
  ctx.fillRect(0, groundY, width, 10);
  ctx.fillStyle = "#c48a4a"; // pământul
  ctx.fillRect(0, groundY + 10, width, height - groundY - 10);
  ctx.fillStyle = "rgba(90, 64, 32, 0.25)"; // dungi care fug, ca să se simtă viteza
  for (let x = -(scroll % 60); x < width; x += 60) {
    ctx.fillRect(x, groundY + 22, 26, 4);
  }
}

function drawHills(ctx, offset, width, baseY, amplitude, color, frequency) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= width; x += 20) {
    ctx.lineTo(x, baseY - amplitude - Math.sin((x + offset) * frequency) * amplitude * 0.6);
  }
  ctx.lineTo(width, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawPalms(ctx, offset, width, groundY) {
  const first = Math.floor(offset / PALM_SPACING);
  for (let i = first; (i * PALM_SPACING - offset) < width + PALM_SPACING; i++) {
    const x = i * PALM_SPACING - offset;
    const height = 120 + ((i * 37) % 60); // fiecare palmier are altă înălțime
    drawPalm(ctx, x, groundY, height);
  }
}

function drawPalm(ctx, x, groundY, height) {
  const topX = x + 22;
  const topY = groundY - height;
  ctx.strokeStyle = "#b07a3f";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + 4, groundY - height / 2, topX, topY);
  ctx.stroke();
  ctx.fillStyle = "#6fa544";
  [-2.6, -1.9, -1.2, -0.5, 0.2].forEach((angle) => {
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(28, 0, 30, 8, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// ---------- Maimuța (se uită spre dreapta; tălpile la y) ----------
function drawMonkey(ctx, { x, y, isDucking, isAirborne, runPhase }) {
  ctx.save();
  ctx.translate(x, y);
  if (isDucking) ctx.scale(1.15, 0.6); // aplecată: mai lată și mai joasă

  const swing = isAirborne ? 0.7 : Math.sin(runPhase) * 0.7;
  ctx.strokeStyle = FUR;
  ctx.lineCap = "round";

  ctx.lineWidth = 5; // coada
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.bezierCurveTo(-34, -20, -38, -46, -24, -48);
  ctx.stroke();

  ctx.lineWidth = 7; // picioarele
  drawLimb(ctx, -5, -16, swing, 16);
  drawLimb(ctx, 6, -16, -swing, 16);

  ctx.fillStyle = FUR; // corpul
  ctx.beginPath();
  ctx.ellipse(0, -30, 15, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FACE; // burtica
  ctx.beginPath();
  ctx.ellipse(4, -27, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 6; // brațele: în aer le ridică de bucurie
  drawLimb(ctx, 4, -38, isAirborne ? -2.6 : -swing - 0.4, 15);

  drawMonkeyHead(ctx);
  ctx.restore();
}

function drawMonkeyHead(ctx) {
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.arc(10, -52, 14, 0, Math.PI * 2); // capul
  ctx.arc(-3, -55, 6, 0, Math.PI * 2);  // urechea
  ctx.fill();
  ctx.fillStyle = FACE;
  ctx.beginPath();
  ctx.ellipse(15, -49, 9, 8, 0, 0, Math.PI * 2); // fața
  ctx.fill();
  ctx.fillStyle = DARK;
  ctx.beginPath();
  ctx.arc(13, -53, 2, 0, Math.PI * 2); // ochii
  ctx.arc(19, -53, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = DARK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(17, -47, 4, 0.2, Math.PI - 0.6); // zâmbetul
  ctx.stroke();
}

// Un braț sau un picior: o linie groasă care se rotește în jurul umărului / șoldului
function drawLimb(ctx, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, length);
  ctx.stroke();
  ctx.restore();
}

// ---------- Fermierul (aleargă spre dreapta, cu plasa ridicată) ----------
function drawFarmer(ctx, x, groundY, runPhase) {
  ctx.save();
  ctx.translate(x, groundY);
  const swing = Math.sin(runPhase) * 0.6;
  ctx.lineCap = "round";

  ctx.strokeStyle = "#3d5a8a"; // picioarele, în salopetă
  ctx.lineWidth = 10;
  drawLimb(ctx, -6, -40, swing, 40);
  drawLimb(ctx, 6, -40, -swing, 40);

  ctx.fillStyle = "#c8553d"; // cămașa în carouri (roșie)
  ctx.fillRect(-15, -82, 30, 44);
  ctx.fillStyle = "#3d5a8a"; // pieptarul salopetei
  ctx.fillRect(-10, -68, 20, 30);

  ctx.strokeStyle = "#8a5a2b"; // coada plasei
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -74);
  ctx.lineTo(36, -104);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)"; // plasa
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(44, -112, 13, 15, 0.6, 0, Math.PI * 2);
  ctx.moveTo(34, -112);
  ctx.lineTo(54, -112);
  ctx.moveTo(44, -126);
  ctx.lineTo(44, -98);
  ctx.stroke();

  ctx.fillStyle = "#f1c27d"; // capul
  ctx.beginPath();
  ctx.arc(2, -93, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8c15a"; // pălăria de paie
  ctx.beginPath();
  ctx.ellipse(2, -101, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -112, 20, 11);
  ctx.strokeStyle = DARK; // sprânceana supărată și mustața
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -98);
  ctx.lineTo(11, -95);
  ctx.moveTo(4, -88);
  ctx.lineTo(13, -88);
  ctx.stroke();
  ctx.restore();
}

// ---------- Obstacolele ----------
function drawObstacle(ctx, obstacle, groundY) {
  if (obstacle.type === "branch") drawBranch(ctx, obstacle);
  else if (obstacle.type === "rock") drawRock(ctx, obstacle, groundY);
  else drawLog(ctx, obstacle, groundY);
}

function drawLog(ctx, { x, w, h }, groundY) {
  const top = groundY - h;
  ctx.fillStyle = "#8a5a2b";
  ctx.beginPath();
  ctx.roundRect(x, top, w, h, 10);
  ctx.fill();
  ctx.fillStyle = "#d9a86a"; // capătul tăiat, cu inelele lemnului
  ctx.beginPath();
  ctx.ellipse(x + w - 8, top + h / 2, 9, h / 2 - 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#a0662b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x + w - 8, top + h / 2, 4, h / 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRock(ctx, { x, w, h }, groundY) {
  ctx.fillStyle = "#9a948a";
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + 2, groundY - h, x + w * 0.55, groundY - h);
  ctx.quadraticCurveTo(x + w, groundY - h * 0.8, x + w, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)"; // lumina de pe piatră
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, groundY - h * 0.7, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

// Creanga atârnă de sus; partea ei de jos e la „bottom”
function drawBranch(ctx, { x, w, bottom }) {
  ctx.strokeStyle = "#6b4423";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 30, 0);
  ctx.quadraticCurveTo(x + w / 2, bottom - 4, x + w + 30, bottom - 40);
  ctx.stroke();
  ctx.fillStyle = "#3f7a2a"; // frunzele care atârnă
  for (let leafX = x + 8; leafX < x + w; leafX += 22) {
    ctx.beginPath();
    ctx.ellipse(leafX, bottom - 10, 9, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------- Mesajul mare de sus și pericolul ----------
function drawBanner(ctx, text, width) {
  ctx.font = "bold 26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(255, 252, 245, 0.95)";
  ctx.strokeText(text, width / 2, 48);
  ctx.fillStyle = "#3b2a1a";
  ctx.fillText(text, width / 2, 48);
}

// Marginea din stânga se înroșește când fermierul e aproape (strength: 0–1)
function drawDanger(ctx, strength, height) {
  const glow = ctx.createLinearGradient(0, 0, 140, 0);
  glow.addColorStop(0, `rgba(200, 85, 61, ${0.55 * strength})`);
  glow.addColorStop(1, "rgba(200, 85, 61, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 140, height);
}
