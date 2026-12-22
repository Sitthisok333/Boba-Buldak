import { getSauce, getSinker, getSnack, getTea, getTopping } from './catalog';
import type { BackdropId, Customer, OrderRecipe, OutfitId } from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'petal' | 'steam' | 'heart' | 'flame';
  rotation: number;
  vRot: number;
}

export interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface CustomerHitBox {
  customerId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RenderCafeState {
  time: number;
  nightMode: boolean;
  backdrop: BackdropId;
  mochiOutfit: OutfitId;
  customers: Customer[];
  isEndlessCozy: boolean;
  happyHourActive: boolean;
  hoveredCustomerId: string | null;
  particles: Particle[];
  popups: FloatingPopup[];
}

interface ThemePalette {
  wallTop: string;
  wallBottom: string;
  windowSky: string;
  windowFrame: string;
  counterTop: string;
  counterFront: string;
  counterTrim: string;
  shelfWood: string;
  ink: string;
  bubbleBg: string;
  bubbleShadow: string;
  accent: string;
  text: string;
  softText: string;
  mint: string;
  spicy: string;
  caramel: string;
}

function getPalette(nightMode: boolean, backdrop: BackdropId): ThemePalette {
  if (nightMode) {
    return {
      wallTop: backdrop === 'sakura' ? '#382534' : '#2C202B',
      wallBottom: backdrop === 'fairy' ? '#3F2D3A' : '#352634',
      windowSky: backdrop === 'sakura' ? '#4A3148' : '#231922',
      windowFrame: '#684B62',
      counterTop: '#563C4D',
      counterFront: '#3D2C3A',
      counterTrim: '#F2B46D',
      shelfWood: '#523848',
      ink: '#FCEFE4',
      bubbleBg: '#463242',
      bubbleShadow: 'rgba(12, 7, 12, 0.45)',
      accent: '#FF9CB5',
      text: '#FCEFE4',
      softText: '#D8BFD1',
      mint: '#7DD39D',
      spicy: '#FF6959',
      caramel: '#F2B46D',
    };
  }

  return {
    wallTop: backdrop === 'sakura' ? '#FDEEF2' : backdrop === 'fairy' ? '#FDF3D7' : '#FFF8DC',
    wallBottom: backdrop === 'sakura' ? '#F9E1E7' : '#F9F0D8',
    windowSky: backdrop === 'sakura' ? '#FFF5F8' : '#EBF7FB',
    windowFrame: '#DCC39A',
    counterTop: '#E8B878',
    counterFront: '#D99B52',
    counterTrim: '#F4C44E',
    shelfWood: '#C99763',
    ink: '#4B342B',
    bubbleBg: '#FFFDF2',
    bubbleShadow: 'rgba(75, 52, 43, 0.16)',
    accent: '#F4C44E',
    text: '#4B342B',
    softText: '#7A5C4E',
    mint: '#75BC88',
    spicy: '#EC4C3B',
    caramel: '#D99B52',
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawMochiCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  outfit: OutfitId,
  time: number,
  isBlinking: boolean,
  spicy: boolean,
  happy: boolean,
  inkColor = '#4B342B'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * (happy ? 7 : 2.6)) * (happy ? 4 : 2);
  ctx.translate(0, bob);

  // Determine outfit colors
  const bodyColor = outfit === 'strawberry' ? '#F4A3BC' : outfit === 'chef' ? '#FFFDF2' : '#F6C84C';
  const sleeveColor = outfit === 'strawberry' ? '#E483A2' : outfit === 'chef' ? '#EFE8DA' : '#E2AE2D';

  // Cozy body / hoodie / jacket
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-34, 42);
  ctx.quadraticCurveTo(-36, 12, -20, 6);
  ctx.lineTo(20, 6);
  ctx.quadraticCurveTo(36, 12, 34, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hoodie strings or chef scarf & buttons
  if (outfit === 'chef') {
    // Red scarf
    ctx.fillStyle = '#EC4C3B';
    roundRectPath(ctx, -22, 4, 44, 11, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 12);
    ctx.lineTo(18, 28);
    ctx.lineTo(8, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tiny jacket buttons
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(-5, 25, 2.2, 0, Math.PI * 2);
    ctx.arc(-5, 34, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hoodie collar fold
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.ellipse(0, 9, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hoodie pocket seam
    ctx.strokeStyle = sleeveColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, 34);
    ctx.lineTo(-10, 26);
    ctx.lineTo(10, 26);
    ctx.lineTo(14, 34);
    ctx.stroke();
    // Drawstrings
    ctx.strokeStyle = '#FFFDF2';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-6, 22);
    ctx.moveTo(6, 12);
    ctx.lineTo(6, 22);
    ctx.stroke();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
  }

  // Matching yellow Pochi bow tie (#F4B41A with cream knot #FFF8DC)
  drawRibbonBow(ctx, 0, 12, 0.72, '#F4B41A', '#FFF8DC', inkColor, false);

  // Shiba ears (pointy triangular)
  const earWiggle = Math.sin(time * 3.1) * 0.04;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 22, -33);
    ctx.rotate(side * (0.28 + earWiggle));
    ctx.fillStyle = '#E5A85C';
    ctx.beginPath();
    ctx.moveTo(-11, 10);
    ctx.quadraticCurveTo(-2, -18, 12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Inner ear
    ctx.fillStyle = '#FCE1C8';
    ctx.beginPath();
    ctx.moveTo(-5, 7);
    ctx.quadraticCurveTo(0, -8, 6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Chubby Shiba head
  ctx.fillStyle = '#E5A85C';
  ctx.beginPath();
  ctx.ellipse(0, -14, 34, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream muzzle/cheeks mask
  ctx.fillStyle = '#FFF6E3';
  ctx.beginPath();
  ctx.ellipse(-13, -6, 16, 13, -0.1, 0, Math.PI * 2);
  ctx.ellipse(13, -6, 16, 13, 0.1, 0, Math.PI * 2);
  ctx.ellipse(0, -3, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute tan eyebrow beans
  ctx.fillStyle = '#FFF2D6';
  ctx.beginPath();
  ctx.ellipse(-12, -26, 4.5, 2.7, -0.2, 0, Math.PI * 2);
  ctx.ellipse(12, -26, 4.5, 2.7, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Rosy blush cheeks
  ctx.fillStyle = spicy ? 'rgba(236, 76, 59, 0.55)' : 'rgba(244, 143, 177, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-20, -6, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(20, -6, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes: spicy > < , happy arcs, sleepy/blinking curves, or soft round sleepy eyes
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  if (spicy) {
    // Left >
    ctx.beginPath();
    ctx.moveTo(-17, -17);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-17, -11);
    ctx.stroke();
    // Right <
    ctx.beginPath();
    ctx.moveTo(17, -17);
    ctx.lineTo(10, -14);
    ctx.lineTo(17, -11);
    ctx.stroke();
    // Sweat drop
    ctx.fillStyle = '#8AD4F5';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(27, -26);
    ctx.quadraticCurveTo(33, -15, 27, -13);
    ctx.quadraticCurveTo(21, -15, 27, -26);
    ctx.fill();
    ctx.stroke();
  } else if (happy || isBlinking) {
    // Happy sleepy curved arches
    ctx.beginPath();
    ctx.arc(-13, -13, 5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, -13, 5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    // Sleepy cozy Shiba eyes (half-lidded)
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(-13, -14, 3.8, 0, Math.PI * 2);
    ctx.arc(13, -14, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-14.2, -15.2, 1.3, 0, Math.PI * 2);
    ctx.arc(11.8, -15.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    // Sleepy eyelid line
    ctx.strokeStyle = '#D18E42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-17, -16.5);
    ctx.lineTo(-9, -16.5);
    ctx.moveTo(9, -16.5);
    ctx.lineTo(17, -16.5);
    ctx.stroke();
  }

  // Nose & cozy mouth
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.ellipse(0, -8, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(-4, 0, -7, -2);
  ctx.moveTo(0, -5);
  ctx.quadraticCurveTo(4, 0, 7, -2);
  ctx.stroke();

  // Chef toque hat!
  if (outfit === 'chef') {
    ctx.save();
    ctx.translate(0, -39);
    ctx.fillStyle = '#FFFDF2';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-11, -9, 10, 0, Math.PI * 2);
    ctx.arc(11, -9, 10, 0, Math.PI * 2);
    ctx.arc(0, -14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, -16, -6, 32, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawHeartShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  stroke?: string,
  lineWidth = 2
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.48);
  ctx.bezierCurveTo(-size * 1.15, -size * 0.22, -size * 0.58, -size * 1.05, 0, -size * 0.26);
  ctx.bezierCurveTo(size * 0.58, -size * 1.05, size * 1.15, -size * 0.22, 0, size * 0.48);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawRibbonBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  bowColor = '#F4B41A',
  knotColor = '#FFF8DC',
  inkColor = '#4B342B',
  withTails = true
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Optional dangling ribbon tails
  if (withTails) {
    ctx.fillStyle = bowColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 2, 3);
      ctx.quadraticCurveTo(side * 10, 14, side * 14, 21);
      ctx.lineTo(side * 6, 17);
      ctx.lineTo(side * 2, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Left & right rounded loops
  ctx.fillStyle = bowColor;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 12, -13, side * 24, -10, side * 22, 1);
    ctx.bezierCurveTo(side * 21, 12, side * 9, 10, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner crease highlight
    ctx.strokeStyle = knotColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * 7, -1);
    ctx.lineTo(side * 14, -2);
    ctx.stroke();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
  }

  // Cream center knot (#FFF8DC)
  ctx.fillStyle = knotColor;
  roundRectPath(ctx, -6, -6, 12, 12, 4.5);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Mimi the Ribbon Kitten — sunny yellow edition:
 * - Butter-yellow fur (#FFE680)
 * - Honey-gold cardigan (#F6C84C) with cream polka dots (#FFF8DC)
 * - Golden-yellow bow (#F4B41A) with cream knot (#FFF8DC)
 * - Soft pulsing golden aura
 */
export function drawMimiCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  isBlinking: boolean,
  spicy: boolean,
  happy: boolean,
  inkColor = '#4B342B',
  withAura = true
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * (happy ? 7.2 : 2.9) + 0.7) * (happy ? 4 : 2);
  ctx.translate(0, bob);

  // Soft pulsing golden aura behind Mimi
  if (withAura) {
    const pulse = 0.88 + 0.12 * Math.sin(time * 2.8);
    const aura = ctx.createRadialGradient(0, -6, 8, 0, -6, 56 * pulse);
    aura.addColorStop(0, 'rgba(255, 230, 128, 0.56)');
    aura.addColorStop(0.55, 'rgba(246, 200, 76, 0.24)');
    aura.addColorStop(1, 'rgba(246, 200, 76, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -6, 56 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gently wagging butter-yellow kitten tail (#FFE680)
  ctx.save();
  const tailSwing = Math.sin(time * (happy ? 7.5 : 3.2)) * 0.18;
  ctx.translate(22, 32);
  ctx.rotate(tailSwing);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(22, -4, 18, -22);
  ctx.stroke();
  ctx.strokeStyle = '#FFE680';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(22, -4, 18, -22);
  ctx.stroke();
  ctx.restore();

  // Honey-gold cardigan (#F6C84C) with cream polka dots (#FFF8DC)
  ctx.fillStyle = '#F6C84C';
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-32, 42);
  ctx.quadraticCurveTo(-34, 12, -18, 6);
  ctx.lineTo(18, 6);
  ctx.quadraticCurveTo(34, 12, 32, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream polka dots clipped nicely inside the cardigan
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-31, 41);
  ctx.quadraticCurveTo(-33, 13, -17, 7);
  ctx.lineTo(17, 7);
  ctx.quadraticCurveTo(33, 13, 31, 41);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#FFF8DC';
  for (const [dx, dy, dr] of [
    [-20, 17, 3.1],
    [-10, 27, 3.0],
    [-22, 34, 2.8],
    [12, 16, 3.1],
    [22, 26, 3.0],
    [11, 35, 2.8],
    [23, 38, 2.5],
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Cream cardigan placket & scalloped collar (#FFF8DC)
  ctx.fillStyle = '#FFF8DC';
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 9, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 41);
  ctx.stroke();
  // Tiny golden buttons
  ctx.fillStyle = '#F4B41A';
  for (const by of [21, 30]) {
    ctx.beginPath();
    ctx.arc(0, by, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Mini matching yellow bow charm at cardigan collar
  drawRibbonBow(ctx, 0, 13, 0.56, '#F4B41A', '#FFF8DC', inkColor, false);

  // Pointy butter-yellow kitten ears (#FFE680)
  const earWiggle = Math.sin(time * 3.5 + 1.1) * 0.045;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 20, -32);
    ctx.rotate(side * (0.24 + earWiggle));
    ctx.fillStyle = '#FFE680';
    ctx.beginPath();
    ctx.moveTo(-11, 11);
    ctx.quadraticCurveTo(-1, -18, 12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream inner ear (#FFF8DC)
    ctx.fillStyle = '#FFF8DC';
    ctx.beginPath();
    ctx.moveTo(-5.5, 7.5);
    ctx.quadraticCurveTo(0, -8.5, 6, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Chubby butter-yellow kitten head (#FFE680)
  ctx.fillStyle = '#FFE680';
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -14, 32, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cream muzzle pad (#FFF8DC)
  ctx.fillStyle = '#FFF8DC';
  ctx.beginPath();
  ctx.ellipse(0, -4, 15, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Forehead sunny cream fluff tuft
  ctx.fillStyle = '#FFF8DC';
  ctx.beginPath();
  ctx.ellipse(-5, -33, 4.5, 3, -0.3, 0, Math.PI * 2);
  ctx.ellipse(5, -33, 4.5, 3, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Rosy blush cheeks
  ctx.fillStyle = spicy ? 'rgba(236, 76, 59, 0.56)' : 'rgba(244, 143, 177, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-18, -6, 6, 3.6, 0, 0, Math.PI * 2);
  ctx.ellipse(18, -6, 6, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate cocoa whiskers
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 22, -9);
    ctx.lineTo(side * 33, -11);
    ctx.moveTo(side * 22, -5);
    ctx.lineTo(side * 32, -3);
    ctx.stroke();
  }

  // Eyes: spicy > <, happy/blink arches, or sparkling kitten eyes
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.6;
  if (spicy) {
    ctx.beginPath();
    ctx.moveTo(-16, -16);
    ctx.lineTo(-9, -13);
    ctx.lineTo(-16, -10);
    ctx.moveTo(16, -16);
    ctx.lineTo(9, -13);
    ctx.lineTo(16, -10);
    ctx.stroke();

    ctx.fillStyle = '#8AD4F5';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(25, -24);
    ctx.quadraticCurveTo(31, -14, 25, -12);
    ctx.quadraticCurveTo(19, -14, 25, -24);
    ctx.fill();
    ctx.stroke();
  } else if (happy || isBlinking) {
    ctx.beginPath();
    ctx.arc(-12, -12.5, 4.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -12.5, 4.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(-12, -13, 3.8, 0, Math.PI * 2);
    ctx.arc(12, -13, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-13.3, -14.3, 1.4, 0, Math.PI * 2);
    ctx.arc(10.7, -14.3, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute nose & :3 kitten smile
  ctx.fillStyle = '#E58A9B';
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -8, 3.4, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -5.8);
  ctx.quadraticCurveTo(-3.6, -1.2, -6.5, -3.5);
  ctx.moveTo(0, -5.8);
  ctx.quadraticCurveTo(3.6, -1.2, 6.5, -3.5);
  ctx.stroke();

  // Signature golden-yellow ear ribbon bow (#F4B41A) with cream knot (#FFF8DC)
  ctx.save();
  ctx.translate(18, -32);
  ctx.rotate(0.28);
  drawRibbonBow(ctx, 0, 0, 0.85, '#F4B41A', '#FFF8DC', inkColor, true);
  ctx.restore();

  ctx.restore();
}

function drawRegularChibi(
  ctx: CanvasRenderingContext2D,
  customer: Customer,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  inkColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * (customer.happyTimer > 0 ? 7.5 : 2.8) + customer.slotIndex * 1.3) * (customer.happyTimer > 0 ? 4 : 1.8);
  ctx.translate(0, bob);

  const isGirl = customer.gender === 'girl';
  const skin = '#FFEAD2';

  // Back hair for girls (ponytail / twin buns)
  ctx.fillStyle = customer.hairColor;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.8;

  if (customer.characterId === 'mina') {
    // High ponytail
    ctx.beginPath();
    ctx.ellipse(26, -24, 11, 16, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (customer.characterId === 'sora') {
    // Twin buns
    ctx.beginPath();
    ctx.arc(-26, -34, 10, 0, Math.PI * 2);
    ctx.arc(26, -34, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (customer.characterId === 'yuna') {
    // Flowing bob silhouette
    ctx.beginPath();
    ctx.ellipse(0, -8, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Coordinated Yellow Outfit (sundress or hoodie)
  ctx.fillStyle = customer.outfitShade;
  ctx.beginPath();
  ctx.moveTo(-30, 42);
  ctx.quadraticCurveTo(-30, 12, -16, 6);
  ctx.lineTo(16, 6);
  ctx.quadraticCurveTo(30, 12, 30, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isGirl) {
    // Cute sundress collar trim
    ctx.fillStyle = '#FFFDF2';
    ctx.beginPath();
    ctx.ellipse(0, 9, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = customer.outfitShadeDark;
    ctx.fillRect(-10, 20, 4, 20);
    ctx.fillRect(6, 20, 4, 20);
  } else {
    // Hoodie trim & drawstrings
    ctx.fillStyle = customer.outfitShadeDark;
    ctx.beginPath();
    ctx.ellipse(0, 10, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFDF2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 13);
    ctx.lineTo(-5, 24);
    ctx.moveTo(5, 13);
    ctx.lineTo(5, 24);
    ctx.stroke();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.8;
  }

  // Chibi face
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -14, 27, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front hair bangs
  ctx.fillStyle = customer.hairColor;
  ctx.beginPath();
  ctx.arc(0, -18, 27.5, Math.PI * 0.96, Math.PI * 2.04);
  ctx.quadraticCurveTo(15, -16, 8, -22);
  ctx.quadraticCurveTo(0, -13, -8, -22);
  ctx.quadraticCurveTo(-18, -16, -27, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Extra accessories per character
  if (customer.characterId === 'yuna') {
    // Hair clip!
    ctx.fillStyle = '#F4C44E';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -21, -24, 11, 5, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (customer.characterId === 'leo') {
    // Cozy yellow cap
    ctx.fillStyle = customer.outfitShadeDark;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -24, 26, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cap brim
    ctx.fillStyle = customer.outfitShade;
    ctx.beginPath();
    ctx.ellipse(12, -24, 20, 5.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (customer.characterId === 'kenji') {
    // Cute tousled hair tufts
    ctx.fillStyle = customer.hairColor;
    ctx.beginPath();
    ctx.moveTo(-8, -42);
    ctx.lineTo(-2, -50);
    ctx.lineTo(4, -42);
    ctx.lineTo(12, -47);
    ctx.lineTo(14, -39);
    ctx.fill();
  }

  // Blush cheeks
  const spicy = customer.spicyTimer > 0;
  ctx.fillStyle = spicy ? 'rgba(236, 76, 59, 0.62)' : 'rgba(244, 143, 177, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-15, -6, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -6, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  if (spicy) {
    // Spicy > < eyes + sweat drop
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-8, -11.5);
    ctx.lineTo(-14, -9);
    ctx.moveTo(14, -14);
    ctx.lineTo(8, -11.5);
    ctx.lineTo(14, -9);
    ctx.stroke();

    ctx.fillStyle = '#8AD4F5';
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, -22);
    ctx.quadraticCurveTo(28, -12, 22, -10);
    ctx.quadraticCurveTo(16, -12, 22, -22);
    ctx.fill();
    ctx.stroke();
  } else if (customer.leaving === 'sigh') {
    ctx.beginPath();
    ctx.moveTo(-14, -11);
    ctx.lineTo(-7, -11);
    ctx.moveTo(7, -11);
    ctx.lineTo(14, -11);
    ctx.stroke();
  } else if (customer.isBlinking || customer.happyTimer > 0) {
    ctx.beginPath();
    ctx.arc(-10, -11, 4.3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, -11, 4.3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-10, -11, 3.6, 0, Math.PI * 2);
    ctx.arc(10, -11, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-11.2, -12.3, 1.3, 0, Math.PI * 2);
    ctx.arc(8.8, -12.3, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2;
  if (spicy) {
    ctx.fillStyle = '#EC4C3B';
    ctx.beginPath();
    ctx.arc(0, -3, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (customer.leaving === 'sigh') {
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -6.5, 4, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMiniRecipeIcon(
  ctx: CanvasRenderingContext2D,
  recipe: OrderRecipe,
  cx: number,
  cy: number,
  size: number,
  inkColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 1.8;

  if (recipe.kind === 'boba') {
    const tea = getTea(recipe.tea);
    const sinker = getSinker(recipe.sinker);
    // Straw
    ctx.fillStyle = '#EC4C3B';
    ctx.beginPath();
    ctx.moveTo(1, -12);
    ctx.lineTo(4, -12);
    ctx.lineTo(2, 2);
    ctx.lineTo(-1, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cup
    ctx.fillStyle = tea.color;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(7, -5);
    ctx.lineTo(5.2, 9);
    ctx.lineTo(-5.2, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Sinkers
    ctx.fillStyle = sinker.color;
    if (recipe.sinker === 'cheese_foam') {
      ctx.fillRect(-6.5, -5, 13, 3.8);
    } else {
      for (const px of [-2.8, 0, 2.8]) {
        ctx.beginPath();
        ctx.arc(px, 6.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Ice cube indicator
    if (recipe.ice) {
      ctx.fillStyle = 'rgba(220, 245, 255, 0.9)';
      ctx.fillRect(-3.5, -2.5, 3.2, 3.2);
      ctx.fillRect(0.6, -1.5, 3.2, 3.2);
    }
    // Dome seal
    ctx.fillStyle = tea.cupTop;
    ctx.beginPath();
    ctx.ellipse(0, -5, 7.6, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (recipe.kind === 'buldak') {
    const sauce = getSauce(recipe.sauce);
    const topping = getTopping(recipe.topping);
    // Ceramic bowl
    ctx.fillStyle = '#E07A5F';
    ctx.beginPath();
    ctx.arc(0, 1, 9, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream rim & broth
    ctx.fillStyle = sauce.color;
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Topping accent
    if (recipe.topping !== 'none') {
      ctx.fillStyle = topping.color;
      if (recipe.topping === 'egg') {
        ctx.beginPath();
        ctx.ellipse(2, 0, 3.2, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(2, 0, 1.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipe.topping === 'cheese') {
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.5, 2, 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-3, -1.8, 6, 3.2);
      }
    }
    // Little flame for 2x Nuclear
    if (recipe.sauce === 'nuclear') {
      ctx.fillStyle = '#FF5722';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(4, -6, 0, -3.5);
      ctx.quadraticCurveTo(-4, -6, 0, -11);
      ctx.fill();
    }
  } else {
    const snack = getSnack(recipe.snack);
    ctx.fillStyle = '#FFFDF2';
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(7, 2);
    ctx.lineTo(5.5, 9);
    ctx.lineTo(-5.5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = snack.color;
    if (recipe.snack === 'classic_fries' || recipe.snack === 'fries') {
      for (const fx of [-4, -1.5, 1, 3.5]) {
        ctx.fillRect(fx, -7, 2.3, 9);
        ctx.strokeRect(fx, -7, 2.3, 9);
      }
      if (recipe.snack === 'fries') {
        // Melted cheese wave on top of Cheese Fries
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(-5.2, -3);
        ctx.quadraticCurveTo(-2, -6.5, 0.5, -2.5);
        ctx.quadraticCurveTo(3, -6, 6, -3);
        ctx.lineTo(5, 0);
        ctx.quadraticCurveTo(2, -1.5, 0, 0.5);
        ctx.quadraticCurveTo(-3, -1.5, -5.2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      for (const [bx, by] of [
        [-3, 0],
        [3, 0],
        [0, -3.5],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function shortRecipeTag(recipe: OrderRecipe): string {
  if (recipe.kind === 'boba') {
    const tea = getTea(recipe.tea);
    const sinker = getSinker(recipe.sinker);
    return `${tea.short}·${sinker.short}${recipe.ice ? ' ❄' : ' NoIce'}`;
  }
  if (recipe.kind === 'buldak') {
    const sauce = getSauce(recipe.sauce);
    const top = recipe.topping === 'none' ? '' : `·${getTopping(recipe.topping).short}`;
    return `${sauce.short}${top}`;
  }
  return getSnack(recipe.snack).short;
}

export function renderCafeScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderCafeState
): CustomerHitBox[] {
  const pal = getPalette(state.nightMode, state.backdrop);
  const hitBoxes: CustomerHitBox[] = [];

  // 1. Wall background
  const wallGrad = ctx.createLinearGradient(0, 0, 0, height);
  wallGrad.addColorStop(0, pal.wallTop);
  wallGrad.addColorStop(1, pal.wallBottom);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical cozy wainscoting stripes
  ctx.save();
  ctx.globalAlpha = state.nightMode ? 0.08 : 0.25;
  ctx.fillStyle = state.nightMode ? '#F2B46D' : '#DCC39A';
  for (let sx = 0; sx < width; sx += 44) {
    ctx.fillRect(sx, 0, 2, height * 0.72);
  }
  ctx.restore();

  // 2. Backdrop Windows & Shelves
  const windowY = height * 0.14;
  const windowH = height * 0.45;
  const windowPositions = width > 700 ? [0.22, 0.5, 0.78] : [0.26, 0.74];
  const windowW = Math.min(180, width * 0.18);

  for (const frac of windowPositions) {
    const wx = width * frac - windowW / 2;
    ctx.save();
    roundRectPath(ctx, wx, windowY, windowW, windowH, 16);
    ctx.fillStyle = pal.windowSky;
    ctx.fill();
    ctx.strokeStyle = pal.windowFrame;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Window cross pane
    ctx.beginPath();
    ctx.moveTo(wx + windowW / 2, windowY);
    ctx.lineTo(wx + windowW / 2, windowY + windowH);
    ctx.moveTo(wx, windowY + windowH * 0.58);
    ctx.lineTo(wx + windowW, windowY + windowH * 0.58);
    ctx.stroke();

    // Cozy sunbeam or moon
    if (state.nightMode) {
      ctx.fillStyle = 'rgba(255, 224, 150, 0.78)';
      ctx.beginPath();
      ctx.arc(wx + windowW * 0.75, windowY + windowH * 0.28, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.backdrop === 'sakura') {
      // Soft sakura branch peeking inside window
      ctx.strokeStyle = '#7A4F48';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(wx + 4, windowY + 18);
      ctx.quadraticCurveTo(wx + windowW * 0.42, windowY + 34, wx + windowW * 0.72, windowY + 24);
      ctx.stroke();
      ctx.fillStyle = '#F7B7C8';
      for (const [bx, by] of [
        [0.24, 24],
        [0.44, 31],
        [0.58, 22],
        [0.7, 25],
      ]) {
        ctx.beginPath();
        ctx.arc(wx + windowW * bx, windowY + by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(255, 232, 148, 0.35)';
      ctx.beginPath();
      ctx.moveTo(wx + 10, windowY + 4);
      ctx.lineTo(wx + windowW * 0.5, windowY + 4);
      ctx.lineTo(wx + windowW * 0.25, windowY + windowH - 4);
      ctx.lineTo(wx + 4, windowY + windowH - 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Fairy lights backdrop: draped warm twinkle garlands
  if (state.backdrop === 'fairy') {
    ctx.save();
    ctx.strokeStyle = state.nightMode ? '#9C7D8D' : '#6A4E42';
    ctx.lineWidth = 2;
    const strandYs = [height * 0.12, height * 0.26];
    strandYs.forEach((sy, sIdx) => {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      const count = 9;
      for (let i = 0; i < count; i++) {
        const x1 = (width / count) * i;
        const x2 = (width / count) * (i + 1);
        const mx = (x1 + x2) / 2;
        ctx.quadraticCurveTo(mx, sy + 24 + sIdx * 6, x2, sy);
      }
      ctx.stroke();

      const bulbs = Math.max(10, Math.floor(width / 64));
      for (let i = 1; i < bulbs; i++) {
        const bx = (width / bulbs) * i;
        const localT = ((bx / (width / count)) % 1);
        const sag = 4 * localT * (1 - localT) * (24 + sIdx * 6);
        const by = sy + sag + 3;
        const twinkle = 0.65 + 0.35 * Math.sin(state.time * 3.8 + i * 1.7 + sIdx * 2.1);

        ctx.fillStyle = state.nightMode
          ? `rgba(255, 214, 128, ${twinkle * 0.45})`
          : `rgba(244, 196, 78, ${twinkle * 0.5})`;
        ctx.beginPath();
        ctx.arc(bx, by, 10 + twinkle * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 3 === 0 ? '#FFE7A3' : i % 3 === 1 ? '#FFC2D1' : '#FFF8DC';
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  // Happy Hour golden glow wash
  if (state.happyHourActive) {
    const pulse = 0.1 + 0.06 * Math.sin(state.time * 6);
    ctx.fillStyle = `rgba(244, 196, 78, ${pulse})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Cafe wall wooden shelf with cute decor props
  const shelfY = height * 0.56;
  ctx.fillStyle = pal.shelfWood;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2;
  ctx.fillRect(width * 0.04, shelfY, width * 0.92, 9);
  ctx.strokeRect(width * 0.04, shelfY, width * 0.92, 9);

  // Tiny potted plant & Ribbon Cafe yellow bow accents on shelf ends
  drawTinyPlant(ctx, width * 0.075, shelfY, pal.ink);
  drawTinyPlant(ctx, width * 0.925, shelfY, pal.ink);
  drawRibbonBow(ctx, width * 0.145, shelfY - 4, 0.52, '#F4B41A', '#FFF8DC', pal.ink, false);
  drawRibbonBow(ctx, width * 0.855, shelfY - 4, 0.52, '#F4B41A', '#FFF8DC', pal.ink, false);
  drawHeartShape(ctx, width * 0.5, height * 0.12 + Math.sin(state.time * 2.2) * 3, 6.5, '#FFE680', pal.ink, 1.4);

  // 4. Customers row (up to 4 slots evenly spaced)
  const counterY = height * 0.78;
  const slots = 4;
  const marginX = Math.max(85, width * 0.12);
  const usableW = Math.max(240, width - marginX * 2);
  const slotStep = usableW / (slots - 1);
  const charScale = Math.max(0.76, Math.min(1.02, height / 260));

  for (const customer of state.customers) {
    const baseSlotX = marginX + customer.slotIndex * slotStep;
    let slideOffset = (1 - customer.entering) * 70;
    let alpha = Math.min(1, customer.entering * 1.4);
    if (customer.leaving !== 'none') {
      const leaveProgress = Math.max(0, customer.leaveTimer);
      slideOffset = leaveProgress * 95;
      alpha = Math.max(0, 1 - leaveProgress * 1.5);
    }

    const cx = baseSlotX + (customer.slotIndex % 2 === 0 ? -slideOffset * 0.5 : slideOffset * 0.5);
    const cy = counterY - 38 * charScale;
    const isHovered = state.hoveredCustomerId === customer.id;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Hover highlight aura under clickable customer
    if (isHovered && customer.leaving === 'none') {
      ctx.fillStyle = 'rgba(244, 196, 78, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 48 * charScale, 52 * charScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw character
    if (customer.characterId === 'mochi') {
      drawMochiCharacter(
        ctx,
        cx,
        cy,
        charScale,
        state.mochiOutfit,
        state.time,
        customer.isBlinking,
        customer.spicyTimer > 0,
        customer.happyTimer > 0,
        pal.ink
      );
    } else if (customer.characterId === 'mimi') {
      drawMimiCharacter(
        ctx,
        cx,
        cy,
        charScale,
        state.time,
        customer.isBlinking,
        customer.spicyTimer > 0,
        customer.happyTimer > 0,
        pal.ink,
        true
      );
    } else {
      drawRegularChibi(ctx, customer, cx, cy, charScale, state.time, pal.ink);
    }

    // Record clickable hitbox (covers character + thought bubble)
    if (customer.leaving === 'none') {
      hitBoxes.push({
        customerId: customer.id,
        x: cx - 72 * charScale,
        y: Math.max(0, cy - 122 * charScale),
        w: 144 * charScale,
        h: 165 * charScale,
      });
    }

    // Order thought bubble above customer (when waiting)
    if (customer.leaving === 'none' && customer.orders.length > 0) {
      drawOrderBubble(ctx, customer, cx, cy - 66 * charScale, charScale, pal, state.isEndlessCozy);
    }

    // Sweet Mochi note or spicy speech bubble
    if (customer.noteText && customer.noteTimer > 0) {
      drawNoteBanner(ctx, cx, cy - 108 * charScale, customer.noteText, pal, width);
    }

    // Nameplate resting on counter edge
    const plateW = customer.characterId === 'mochi' ? 92 : 64;
    const plateY = counterY - 2;
    ctx.fillStyle = customer.characterId === 'mochi' ? '#F4C44E' : pal.bubbleBg;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2;
    roundRectPath(ctx, cx - plateW / 2, plateY, plateW, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = customer.characterId === 'mochi' ? '#4B342B' : pal.text;
    ctx.font = `700 11px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      customer.characterId === 'mochi' ? '★ Mochi 2X' : customer.name,
      cx,
      plateY + 10.5
    );

    ctx.restore();
  }

  // 5. Cozy Cafe Wooden Counter Foreground
  ctx.fillStyle = pal.counterTop;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 3;
  ctx.fillRect(-4, counterY, width + 8, 18);
  ctx.strokeRect(-4, counterY, width + 8, 18);

  ctx.fillStyle = pal.counterFront;
  ctx.fillRect(-4, counterY + 18, width + 8, height - counterY);
  ctx.strokeRect(-4, counterY + 18, width + 8, height - counterY);

  // Subtle decorative horizontal trim
  ctx.fillStyle = pal.counterTrim;
  ctx.fillRect(0, counterY + 24, width, 6);

  // 6. Active Particle Pool
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = p.shape === 'petal' ? Math.min(0.88, lifeRatio * 1.4) : lifeRatio;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.shape === 'circle' || p.shape === 'steam') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (p.shape === 'steam' ? 1.5 - lifeRatio * 0.6 : 1), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'petal') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'star') {
      drawMiniStar(ctx, 0, 0, p.size, p.color);
    } else if (p.shape === 'heart') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, p.size * 0.45);
      ctx.bezierCurveTo(-p.size, -p.size * 0.25, -p.size * 0.5, -p.size, 0, -p.size * 0.2);
      ctx.bezierCurveTo(p.size * 0.5, -p.size, p.size, -p.size * 0.25, 0, p.size * 0.45);
      ctx.fill();
    } else if (p.shape === 'flame') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.1);
      ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size * 0.8);
      ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size * 1.1);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Floating Text Popups
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    if (!pop.active) continue;
    const t = Math.max(0, pop.life / pop.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.8);
    ctx.translate(pop.x, pop.y);
    ctx.scale(pop.scale, pop.scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 18px "Fredoka", sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = state.nightMode ? '#231922' : '#FFFDF2';
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    if (pop.subText) {
      ctx.font = '700 12px "Nunito", sans-serif';
      ctx.strokeText(pop.subText, 0, 17);
      ctx.fillStyle = pal.text;
      ctx.fillText(pop.subText, 0, 17);
    }
    ctx.restore();
  }

  // Empty cafe calm prompt if no customers right now
  if (state.customers.length === 0) {
    ctx.fillStyle = pal.softText;
    ctx.font = '700 15px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Brewing up a warm welcome...', width / 2, height * 0.48);
  }

  return hitBoxes;
}

function drawTinyPlant(ctx: CanvasRenderingContext2D, x: number, shelfY: number, ink: string): void {
  ctx.save();
  ctx.translate(x, shelfY);
  // Leaves
  ctx.fillStyle = '#75BC88';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-7, -21, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(7, -21, 7, 4, 0.5, 0, Math.PI * 2);
  ctx.ellipse(0, -25, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Terracotta pot
  ctx.fillStyle = '#E07A5F';
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(10, -16);
  ctx.lineTo(7, 0);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawOrderBubble(
  ctx: CanvasRenderingContext2D,
  customer: Customer,
  cx: number,
  topY: number,
  scale: number,
  pal: ThemePalette,
  isEndlessCozy: boolean
): void {
  const count = customer.orders.length;
  const itemW = Math.max(76, 86 * scale);
  const bubbleW = Math.min(240, count === 1 ? itemW + 26 : count === 2 ? itemW * 1.9 + 18 : 228);
  const bubbleH = Math.max(54, 58 * scale);
  const bx = cx - bubbleW / 2;
  const by = topY - bubbleH;

  // Bubble shadow
  ctx.fillStyle = pal.bubbleShadow;
  roundRectPath(ctx, bx + 2, by + 3, bubbleW, bubbleH, 14);
  ctx.fill();

  // Main bubble
  ctx.fillStyle = pal.bubbleBg;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, bx, by, bubbleW, bubbleH, 14);
  ctx.fill();
  ctx.stroke();

  // Little speech tail
  ctx.beginPath();
  ctx.moveTo(cx - 7, by + bubbleH - 1);
  ctx.lineTo(cx, by + bubbleH + 8);
  ctx.lineTo(cx + 7, by + bubbleH - 1);
  ctx.fillStyle = pal.bubbleBg;
  ctx.fill();
  ctx.stroke();

  // Draw order items side-by-side
  const cellW = bubbleW / count;
  customer.orders.forEach((slot, idx) => {
    const ix = bx + cellW * idx + cellW / 2;
    const iy = by + bubbleH * 0.4;
    ctx.save();
    if (slot.served) ctx.globalAlpha = 0.36;
    drawMiniRecipeIcon(ctx, slot.recipe, ix, iy, 28 * scale, pal.ink);
    ctx.font = `700 ${Math.round(9.5 * scale)}px "Nunito", sans-serif`;
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = shortRecipeTag(slot.recipe);
    ctx.fillText(label, ix, by + bubbleH - 17 * scale, Math.max(40, cellW - 8));
    ctx.restore();

    if (slot.served) {
      ctx.fillStyle = pal.mint;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ix + 12, iy - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ix + 8.5, iy - 6);
      ctx.lineTo(ix + 11, iy - 3.5);
      ctx.lineTo(ix + 15.5, iy - 8.5);
      ctx.stroke();
    }
  });

  // Fire & Ice combo cue if unserved Boba + Buldak together
  const hasBoba = customer.orders.some((o) => !o.served && o.recipe.kind === 'boba');
  const hasBuldak = customer.orders.some((o) => !o.served && o.recipe.kind === 'buldak');
  if (hasBoba && hasBuldak) {
    ctx.fillStyle = '#EC4C3B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, bx + bubbleW - 36, by - 9, 36, 17, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 9px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔥❄️', bx + bubbleW - 18, by);
  }

  // Patience bar inside bottom edge
  const barW = bubbleW - 16;
  const barX = bx + 8;
  const barY = by + bubbleH - 9;
  ctx.fillStyle = 'rgba(75, 52, 43, 0.14)';
  roundRectPath(ctx, barX, barY, barW, 6, 3);
  ctx.fill();

  if (isEndlessCozy) {
    ctx.fillStyle = pal.mint;
    roundRectPath(ctx, barX, barY, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = pal.text;
    ctx.font = '700 9px "Fredoka", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('∞ Cozy', bx + bubbleW - 6, by - 6);
  } else {
    const ratio = Math.max(0, Math.min(1, customer.patience / Math.max(1, customer.maxPatience)));
    ctx.fillStyle = ratio > 0.45 ? pal.mint : ratio > 0.22 ? '#F4C44E' : pal.spicy;
    roundRectPath(ctx, barX, barY, barW * ratio, 6, 3);
    ctx.fill();
  }
}

function drawNoteBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  text: string,
  pal: ThemePalette,
  canvasWidth: number
): void {
  ctx.save();
  ctx.font = '700 11px "Nunito", sans-serif';
  const tw = Math.min(250, ctx.measureText(text).width + 22);
  const bx = Math.max(10, Math.min(canvasWidth - tw - 10, cx - tw / 2));
  const by = Math.max(8, y - 24);
  ctx.fillStyle = '#FFFDF2';
  ctx.strokeStyle = '#4B342B';
  ctx.lineWidth = 2.2;
  roundRectPath(ctx, bx, by, tw, 26, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4B342B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + tw / 2, by + 13);
  void pal;
  ctx.restore();
}

function drawMiniStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const inner = angle + Math.PI / 5;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    const ix = x + Math.cos(inner) * r * 0.45;
    const iy = y + Math.sin(inner) * r * 0.45;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Illustrated storefront centerpiece for the Title Screen:
 * Unobstructed 4-hero lineup across the counter:
 * - Warm honey-caramel milktea cup (#E8B878) with glossy dark pearls
 * - Mimi the Ribbon Kitten (sunny yellow #FFE680, honey-gold polka-dot cardigan #F6C84C, golden bow #F4B41A / #FFF8DC, golden aura)
 * - Soft golden glow + floating heart between Mimi and Mochi
 * - Mochi VIP in sunny honey hoodie (or equipped outfit) with matching yellow Pochi bow tie
 * - Buldak bowl with cream/terracotta ceramic rim (#E07A5F)
 */
export function renderTitleStorefront(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  nightMode: boolean,
  backdrop: BackdropId,
  mochiOutfit: OutfitId
): void {
  const pal = getPalette(nightMode, backdrop);

  // Warm wall backdrop
  ctx.fillStyle = pal.wallTop;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.45, 20, width / 2, height * 0.45, width * 0.52);
  glow.addColorStop(0, nightMode ? 'rgba(255, 214, 128, 0.24)' : 'rgba(255, 230, 128, 0.42)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Wooden cafe counter ledge positioned cleanly so ears/bows/steam never clip
  const counterY = height * 0.78;
  ctx.fillStyle = pal.counterTop;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 3;
  ctx.fillRect(0, counterY, width, 16);
  ctx.strokeRect(-2, counterY, width + 4, 16);
  ctx.fillStyle = pal.counterFront;
  ctx.fillRect(0, counterY + 16, width, height - counterY);
  ctx.fillStyle = pal.counterTrim;
  ctx.fillRect(0, counterY + 22, width, 5);

  // Gentle ambient sparkles, golden hearts, or sakura petals
  for (let i = 0; i < 10; i++) {
    const px = ((i * 89 + time * (backdrop === 'sakura' ? 22 : 9)) % (width + 40)) - 20;
    const py = ((i * 41 + Math.sin(time * 1.45 + i) * 16) % Math.max(60, counterY - 40)) + 18;
    if (backdrop === 'sakura') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time + i);
      ctx.fillStyle = i % 3 === 0 ? '#FFE680' : '#F7B7C8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (i % 3 === 0) {
      drawHeartShape(ctx, px, py, 5.2, '#FFE680', nightMode ? '#F6C84C' : '#F4B41A', 1.1);
    } else {
      const st = 2.8 + 2.2 * Math.sin(time * 3 + i * 1.4);
      drawMiniStar(ctx, px, py, Math.max(1.5, st), nightMode ? '#FFE680' : '#F4B41A');
    }
  }

  // Ribbon Cafe top corner yellow bows & mini bunting
  drawRibbonBow(ctx, 28, 22, 0.72, '#F4B41A', '#FFF8DC', pal.ink, true);
  drawRibbonBow(ctx, width - 28, 22, 0.72, '#F4B41A', '#FFF8DC', pal.ink, true);

  // Responsive scale ensuring all 4 heroes + steam + bows fit cleanly inside canvas bounds
  const s = Math.min(1.06, Math.max(0.68, Math.min(width / 660, height / 235)));
  const cx = width / 2;

  const bobaX = cx - 220 * s;
  const mimiX = cx - 80 * s;
  const mochiX = cx + 82 * s;
  const buldakX = cx + 224 * s;

  // Soft golden glow strictly between Mimi and Mochi
  const duoMidX = (mimiX + mochiX) / 2;
  const duoMidY = counterY - 56 * s;
  const duoPulse = 0.9 + 0.1 * Math.sin(time * 2.5);
  const duoGlow = ctx.createRadialGradient(duoMidX, duoMidY, 6, duoMidX, duoMidY, 92 * s * duoPulse);
  duoGlow.addColorStop(0, nightMode ? 'rgba(255, 230, 128, 0.48)' : 'rgba(255, 230, 128, 0.68)');
  duoGlow.addColorStop(0.5, 'rgba(246, 200, 76, 0.24)');
  duoGlow.addColorStop(1, 'rgba(246, 200, 76, 0)');
  ctx.fillStyle = duoGlow;
  ctx.beginPath();
  ctx.ellipse(duoMidX, duoMidY, 98 * s * duoPulse, 76 * s * duoPulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1. Left hero prop: Warm honey-caramel milktea cup (#E8B878) with glossy dark pearls
  ctx.save();
  ctx.translate(bobaX, counterY - 46 * s + Math.sin(time * 2.1) * 3);
  ctx.scale(s * 0.95, s * 0.95);
  ctx.strokeStyle = '#4B342B';
  ctx.lineWidth = 3.2;

  // Wide straw
  ctx.fillStyle = '#EC4C3B';
  ctx.beginPath();
  ctx.moveTo(4, -74);
  ctx.lineTo(15, -74);
  ctx.lineTo(6, -12);
  ctx.lineTo(-5, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cup body
  ctx.fillStyle = '#E8B878';
  ctx.beginPath();
  ctx.moveTo(-36, -34);
  ctx.lineTo(36, -34);
  ctx.lineTo(26, 48);
  ctx.lineTo(-26, 48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brown sugar tiger stripes
  ctx.strokeStyle = '#7A4322';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-25, 16);
  ctx.quadraticCurveTo(-12, -2, -22, -24);
  ctx.moveTo(8, 22);
  ctx.quadraticCurveTo(22, 6, 12, -22);
  ctx.stroke();

  // Glossy dark tapioca pearls
  ctx.strokeStyle = '#4B342B';
  ctx.lineWidth = 1.8;
  for (const [px, py] of [
    [-16, 36],
    [-4, 39],
    [9, 37],
    [18, 32],
    [-9, 26],
    [3, 27],
    [13, 22],
  ]) {
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.arc(px, py, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cup foam dome
  ctx.fillStyle = '#FFF7E6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -34, 38, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny sunny yellow Ribbon Cafe straw bow
  drawRibbonBow(ctx, 1, -24, 0.48, '#F4B41A', '#FFF8DC', '#4B342B', false);
  ctx.restore();

  // 2. Center-left hero: Mimi the Ribbon Kitten (sunny yellow palette + golden aura)
  drawMimiCharacter(
    ctx,
    mimiX,
    counterY - 40 * s,
    s * 1.12,
    time,
    Math.sin(time * 0.85 + 1.2) > 0.96,
    false,
    false,
    pal.ink,
    true
  );

  // 3. Center-right hero: Mochi VIP with matching yellow Pochi bow tie
  drawMochiCharacter(
    ctx,
    mochiX,
    counterY - 40 * s,
    s * 1.12,
    mochiOutfit,
    time + 0.5,
    Math.sin(time * 0.9) > 0.96,
    false,
    false,
    pal.ink
  );

  // Floating golden heart gently bobbing between Mimi and Mochi
  const heartY = counterY - 102 * s + Math.sin(time * 2.8) * 5.5;
  const heartScale = 1 + 0.08 * Math.sin(time * 3.6);
  ctx.save();
  ctx.translate(duoMidX, heartY);
  ctx.scale(heartScale, heartScale);
  drawHeartShape(ctx, 0, 0, 15 * s, '#F6C84C', pal.ink, 2.4);
  drawHeartShape(ctx, 0, -1 * s, 9 * s, '#FFE680');
  ctx.restore();
  drawMiniStar(ctx, duoMidX - 18 * s, heartY - 10 * s, 4 * s, '#F4B41A');
  drawMiniStar(ctx, duoMidX + 18 * s, heartY - 4 * s, 3.2 * s, '#FFF8DC');

  // 4. Right hero prop: Buldak bowl with cream/terracotta ceramic rim (#E07A5F)
  ctx.save();
  ctx.translate(buldakX, counterY - 14 * s + Math.sin(time * 2.1 + 1.2) * 3);
  ctx.scale(s * 0.95, s * 0.95);

  // Rising steam curls
  for (let i = -1; i <= 1; i++) {
    const sy = -46 - ((time * 22 + (i + 1) * 14) % 30);
    const sx = i * 16 + Math.sin(time * 3 + i) * 5;
    const sa = 1 - (sy + 46) / -30;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.68, sa));
    ctx.strokeStyle = nightMode ? '#FCEFE4' : '#FFFDF2';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 1.1);
    ctx.stroke();
    ctx.restore();
  }

  // Terracotta ceramic bowl base
  ctx.fillStyle = '#E07A5F';
  ctx.strokeStyle = '#4B342B';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -18, 44, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream ceramic rim
  ctx.fillStyle = '#FFF7E8';
  ctx.beginPath();
  ctx.ellipse(0, -18, 46, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glossy spicy Buldak noodles inside
  ctx.fillStyle = '#D93B2B';
  ctx.beginPath();
  ctx.ellipse(0, -18, 37, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#EC684B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.quadraticCurveTo(-8, -26, 4, -14);
  ctx.quadraticCurveTo(16, -24, 24, -15);
  ctx.stroke();

  // Melted cheese & soft-boiled egg garnish
  ctx.fillStyle = '#F7CE5B';
  ctx.beginPath();
  ctx.ellipse(-10, -19, 10, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFDF2';
  ctx.strokeStyle = '#4B342B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(14, -20, 10, 7, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(14, -20, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Chopsticks leaning on rim
  ctx.strokeStyle = '#D99B52';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(44, -56);
  ctx.moveTo(4, -22);
  ctx.lineTo(48, -48);
  ctx.stroke();

  ctx.restore();

  // Tiny yellow Ribbon Cafe bows decorating the counter front
  drawRibbonBow(ctx, bobaX, counterY + 25, 0.45, '#F4B41A', '#FFF8DC', pal.ink, false);
  drawRibbonBow(ctx, duoMidX, counterY + 25, 0.5, '#F4B41A', '#FFF8DC', pal.ink, false);
  drawRibbonBow(ctx, buldakX, counterY + 25, 0.45, '#F4B41A', '#FFF8DC', pal.ink, false);
}
