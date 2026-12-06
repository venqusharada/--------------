let placedShapes = [];
let paths = [];
let particles = [];

// 🌥️ Кнопки-облака
let clouds = [
  { label: "Домик",   type: 0, x: 100, y: 60, w: 120, speed: 1 },
  { label: "Дерево",  type: 1, x: 250, y: 50, w: 120, speed: -1.2 },
  { label: "Дорожка", type: 2, x: 400, y: 70, w: 120, speed: 1.5 },
  { label: "Камни",   type: 3, x: 550, y: 55, w: 120, speed: -0.8 }
];

let mode = 0; // 0 = Выбор, 1 = Место, 2 = Масштаб, 3 = Пауза, 4 = Рисуем дорожку
let objectType = 0; 

let currentW, currentH, currentRoofW, currentRoofH;
let currentWinW, currentWinH;
let currentX, currentY;
let currentScale = 1.0;
let currentRotation = 0; 

let startDragX, startDragY, startScale, startRotation;
let pathStartX, pathStartY;

function setup() {
  createCanvas(800, 600, WEBGL); 
  frameRate(60);
  textAlign(CENTER, CENTER);
}

function draw() {
  // 1. ФОН
  push();
  resetMatrix(); 
  translate(-width/2, -height/2, 0); 
  noLights();
  fill(135, 206, 250); // Небо
  rect(0, 0, width, height / 3);
  fill(34, 139, 34);   // Трава
  rect(0, height / 3, width, height * (2.0/3.0));
  pop();
  
  // 2. СВЕТ
  lights(); 
  ambientLight(150); 

  // 3. РИСУЕМ ОБЪЕКТЫ (дома, деревья, камни)
  for (let s of placedShapes) {
    drawFrozenShape(s);
  }
  
  // 4. ДОРОЖКИ
  for (let p of paths) {
    drawPath(p.startX, p.startY, p.ctrlX1, p.ctrlY1, p.ctrlX2, p.ctrlY2, p.endX, p.endY);
  }

  // 5. ШАРИКИ
  for (let i = particles.length - 1; i >= 0; i--) {
    let pt = particles[i];
    pt.update();
    pt.display();
    if (pt.isFinished()) {
      turnOnLightNear(pt.path.endX, pt.path.endY);
      particles.splice(i, 1);
    }
  }

  // 6. ЛОГИКА
  if (mode == 0) {
    if (objectType == 0) generateHouse(); 
    else if (objectType == 1) generateTree();
    
    currentX = mouseX - width/2; 
    currentY = mouseY - height/2;
    currentScale = 1.0;
    currentRotation = 0;
    
    if (objectType < 2) drawLiveShape(); 
  
  } else if (mode == 1) {
    currentX = mouseX - width/2;
    currentY = mouseY - height/2;
    if (objectType < 2) drawLiveShape();
    
  } else if (mode == 2) {
    let deltaX = (mouseX - width/2) - startDragX;
    let deltaY = (mouseY - height/2) - startDragY;
    currentScale = startScale + (deltaX / 200.0);
    if (currentScale < 0.2) currentScale = 0.2; 
    currentRotation = startRotation + (deltaY / 200.0);
    
    drawLiveShape();
    drawGizmo(currentX, currentY, currentScale);
    
  } else if (mode == 3) {
    if (objectType < 2) drawLiveShape();

  } else if (mode == 4) {
    drawPath(pathStartX, pathStartY, pathStartX, pathStartY, mouseX - width/2, mouseY - height/2, mouseX - width/2, mouseY - height/2);
  }
  
  // 7. ИНТЕРФЕЙС И ОБЛАКА
  updateClouds(); 
  drawUI();
}

// 🆕 Логика движения облаков
function updateClouds() {
  for (let c of clouds) {
    c.x += c.speed;
    if (c.x - c.w/2 < 10) { c.x = 10 + c.w/2; c.speed *= -1; }
    if (c.x + c.w/2 > width - 10) { c.x = width - 10 - c.w/2; c.speed *= -1; }
  }
}

// 🖱️ Клик и зажатие мышки
function mousePressed() {
  if (checkMenuClick()) return;

  // 🆕 Если выбраны КАМНИ — сразу начинаем кисть
  if (objectType == 3) {
    placeStone(mouseX - width/2, mouseY - height/2);
    return; // Выходим, чтобы не запускать логику домиков
  }

  if (mode == 0) {
    if (objectType == 2) {
      pathStartX = mouseX - width/2; 
      pathStartY = mouseY - height/2;
      mode = 4;
    } else {
      mode = 1; 
    }
  } else if (mode == 1) {
    currentX = mouseX - width/2;
    currentY = mouseY - height/2;
    startDragX = currentX; startDragY = currentY;
    startScale = currentScale; startRotation = currentRotation;
    mode = 2;
  } else if (mode == 2) {
    placedShapes.push(new ShapeData(
      objectType, currentX, currentY, 
      currentW, currentH, currentRoofW, currentRoofH, currentWinW, currentWinH, 
      currentScale, currentRotation, 0, 0, 0, 0, 0, 0, random(-2, 2), random(-2, 2) 
    ));
    mode = 3; 
  } else if (mode == 3) {
    mode = 0; 
  }
}

// 🆕 Рисование камнями (зажатая мышка)
function mouseDragged() {
  if (objectType == 3) {
    placeStone(mouseX - width/2, mouseY - height/2);
  }
}

// 🆕 Функция создания одного камешка
function placeStone(x, y) {
  // Каждый раз при движении мышки создаем камень со случайным сдвигом
  let offsetX = random(-15, 15);
  let offsetY = random(-10, 10);
  
  // Размер камня: база 8 + немного случайности
  let stoneW = random(6, 14);
  let stoneH = random(6, 14);
  
  placedShapes.push(new ShapeData(
    3, 
    x + offsetX, y + offsetY, // Позиция со сдвигом
    stoneW, stoneH, 
    0, 0, 0, 0, 
    1.0, random(TWO_PI), // Случайный поворот
    0, 0, 0, 0, 0, 0, 0, 0 
  ));
}

// 🆕 Проверка клика по облакам
function checkMenuClick() {
  for (let c of clouds) {
    if (dist(mouseX, mouseY, c.x, c.y) < c.w / 2) {
      objectType = c.type;
      mode = 0;
      return true;
    }
  }
  return false;
}

function mouseReleased() {
  if (mode == 4) {
    let pathEndX = mouseX - width/2;
    let pathEndY = mouseY - height/2;
    
    let c1x = pathStartX + (pathEndX - pathStartX) * 0.33 + random(-100, 100);
    let c1y = pathStartY + (pathEndY - pathStartY) * 0.33 + random(-100, 100);
    let c2x = pathStartX + (pathEndX - pathStartX) * 0.66 + random(-100, 100);
    let c2y = pathStartY + (pathEndY - pathStartY) * 0.66 + random(-100, 100);
    
    let newPath = new PathData(pathStartX, pathStartY, c1x, c1y, c2x, c2y, pathEndX, pathEndY);
    paths.push(newPath);
    particles.push(new Particle(newPath));
    mode = 0; 
  }
}

function turnOnLightNear(x, y) {
  for (let s of placedShapes) {
    if (s.type == 0) {
      let d = dist(x, y, s.x, s.y);
      if (d < 200) { 
        s.isLightOn = true; 
      }
    }
  }
}

function generateHouse() {
  currentW = random(120, 250); currentH = random(100, 200);
  currentRoofW = currentW * random(1.2, 1.6); currentRoofH = random(60, 150);
  currentWinW = random(10, 40); currentWinH = random(10, 40); 
}
function generateTree() {
  currentW = random(20, 40); currentH = random(100, 200); 
  currentRoofW = random(100, 200); currentRoofH = random(100, 200); 
}

function drawLiveShape() {
  push();
  translate(currentX, currentY); scale(currentScale); rotateY(currentRotation);
  let shakeX = random(-2, 2); let shakeY = random(-2, 2);

  if (objectType == 0) { 
    fill(255); stroke(0); strokeWeight(2); 
    push(); translate(shakeX, -currentH/2 + shakeY, 0); box(currentW, currentH, currentW * 0.8); pop();
    fill(255); 
    push(); translate(shakeX, -currentH + shakeY, 0); drawRoof(currentRoofW, currentW * 0.8, currentRoofH); pop();
    fill(40, 40, 40); 
    let winOffsetX = currentW / 4; let winOffsetY = currentH * 0.7;
    push(); translate(-winOffsetX + shakeX, -winOffsetY + shakeY, currentW * 0.4 + 1); box(currentWinW, currentWinH, 2); pop();
    push(); translate(winOffsetX + shakeX, -winOffsetY + shakeY, currentW * 0.4 + 1); box(currentWinW, currentWinH, 2); pop();
    fill(200); stroke(0);
    let doorW = currentW * 0.25; let doorH = currentH * 0.4;
    push(); translate(shakeX, -doorH/2 + shakeY, currentW * 0.4 + 1); box(doorW, doorH, 2); pop();
  } else if (objectType == 1) { 
    fill(255); stroke(0); strokeWeight(2); 
    push(); translate(shakeX, -currentH/2 + shakeY, 0); box(currentW, currentH, currentW); pop();
    fill(255); 
    push(); translate(shakeX, -currentH - currentRoofH/2 + shakeY, 0); sphere(currentRoofW/2); pop();
  }
  pop(); 
}

function drawFrozenShape(s) {
  push();
  translate(s.x, s.y); scale(s.scale); rotateY(s.rotation);

  if (s.type == 0) { 
    fill(255); stroke(0); strokeWeight(2);
    push(); translate(s.shakeX, -s.h/2 + s.shakeY, 0); box(s.w, s.h, s.w * 0.8); pop();
    fill(255); 
    push(); translate(s.shakeX, -s.h + s.shakeY, 0); drawRoof(s.roofW, s.w * 0.8, s.roofH); pop();
    if (s.isLightOn) { fill(255, 255, 0); } else { fill(40, 40, 40); }
    let winOffsetX = s.w / 4; let winOffsetY = s.h * 0.7;
    push(); translate(-winOffsetX + s.shakeX, -winOffsetY + s.shakeY, s.w * 0.4 + 1); box(s.winW, s.winH, 2); pop();
    push(); translate(winOffsetX + s.shakeX, -winOffsetY + s.shakeY, s.w * 0.4 + 1); box(s.winW, s.winH, 2); pop();
    fill(200); stroke(0);
    let doorW = s.w * 0.25; let doorH = s.h * 0.4;
    push(); translate(s.shakeX, -doorH/2 + s.shakeY, s.w * 0.4 + 1); box(doorW, doorH, 2); pop();

  } else if (s.type == 1) { 
    fill(255); stroke(0);
    push(); translate(s.shakeX, -s.h/2 + s.shakeY, 0); box(s.w, s.h, s.w); pop();
    fill(255); 
    push(); translate(s.shakeX, -s.h - s.roofH/2 + s.shakeY, 0); sphere(s.roofW/2); pop();
  
  } else if (s.type == 3) { 
    // 🆕 Плоские камни
    fill(180); stroke(0); strokeWeight(1);
    push(); translate(s.shakeX, s.shakeY, 0); rotateZ(s.rotation); ellipse(0, 0, s.w, s.h); pop();
  }
  pop(); 
}

function drawRoof(rW, depth, rH) {
  let halfW = rW/2; let halfD = depth/2;
  beginShape(TRIANGLES);
  vertex(-halfW, 0, halfD); vertex(halfW, 0, halfD); vertex(0, -rH, 0);
  vertex(halfW, 0, halfD); vertex(halfW, 0, -halfD); vertex(0, -rH, 0);
  vertex(halfW, 0, -halfD); vertex(-halfW, 0, -halfD); vertex(0, -rH, 0);
  vertex(-halfW, 0, -halfD); vertex(-halfW, 0, halfD); vertex(0, -rH, 0);
  endShape();
}

function drawPath(x1, y1, cx1, cy1, cx2, cy2, x2, y2) {
  push();
  resetMatrix(); translate(-width/2, -height/2);
  noFill(); stroke(230, 210, 160); strokeWeight(15); 
  bezier(x1 + width/2, y1 + height/2, cx1 + width/2, cy1 + height/2, cx2 + width/2, cy2 + height/2, x2 + width/2, y2 + height/2);
  pop();
}

function drawGizmo(x, y, s) {
  push(); translate(x, y, 0); stroke(0, 0, 0); strokeWeight(2);
  let arrowLength = 80; 
  line(0, 0, arrowLength * s, 0); fill(0, 0, 0); triangle(arrowLength * s, -5, arrowLength * s, 5, arrowLength * s + 10, 0); 
  line(0, 0, 0, arrowLength); triangle(-5, arrowLength, 5, arrowLength, 0, arrowLength + 10); 
  pop();
}

// 🆕 Меню с черным текстом
function drawUI() {
  push();
  resetMatrix(); 
  translate(-width/2, -height/2); 
  
  for (let c of clouds) {
    let isActive = (objectType == c.type);
    
    fill(isActive ? color(150, 255, 150) : color(255, 255, 255, 230)); 
    noStroke();
    
    ellipse(c.x - c.w*0.25, c.y, c.w*0.6, c.w*0.5);
    ellipse(c.x + c.w*0.25, c.y, c.w*0.6, c.w*0.5);
    ellipse(c.x, c.y - c.w*0.1, c.w*0.7, c.w*0.6);
    
    // 🆕 Черный текст
    fill(0); 
    textSize(16);
    text(c.label, c.x, c.y); 
  }
  
  // Подсказки режимов
  fill(0); // Черный текст для подсказок
  textSize(18);
  if (mode == 0) text("1. Клик: Выбрать", width/2, 120);
  else if (mode == 1) text("2. Клик: Поставить", width/2, 120);
  else if (mode == 2) text("3. Води мышкой, клик: Зафиксировать", width/2, 120);
  else if (mode == 3) text("4. Клик: Продолжить", width/2, 120);
  else if (mode == 4) text("Тяни мышку и отпусти для дорожки", width/2, 120);
  
  pop();
}

class ShapeData {
  constructor(t, x, y, w, h, roofW, roofH, winW, winH, scale, rot, 
              wallR, wallG, wallB, roofR, roofG, roofB, shakeX, shakeY) {
    this.type = t; this.x = x; this.y = y; this.w = w; this.h = h; this.roofW = roofW; this.roofH = roofH; this.winW = winW; this.winH = winH; 
    this.scale = scale; this.rotation = rot; 
    this.shakeX = shakeX; this.shakeY = shakeY;
    this.isLightOn = false;
  }
}

class PathData {
  constructor(sx, sy, c1x, c1y, c2x, c2y, ex, ey) { 
    this.startX = sx; this.startY = sy; 
    this.ctrlX1 = c1x; this.ctrlY1 = c1y; 
    this.ctrlX2 = c2x; this.ctrlY2 = c2y; 
    this.endX = ex; this.endY = ey; 
  }
}

class Particle {
  constructor(p) { this.path = p; this.t = 0; }
  update() { this.t += 0.01; }
  display() {
    let x = bezierPoint(this.path.startX, this.path.ctrlX1, this.path.ctrlX2, this.path.endX, this.t);
    let y = bezierPoint(this.path.startY, this.path.ctrlY1, this.path.ctrlY2, this.path.endY, this.t);
    push(); resetMatrix(); translate(-width/2, -height/2);
    fill(255, 0, 0); noStroke(); circle(x + width/2, y + height/2, 15); 
    pop();
  }
  isFinished() { return this.t >= 1; }
}