import { RosterConfig, TeacherEntry, TreeEntry } from '../game/types';
import { DEFAULT_BADGE_LOGO_URL, normalizeAssetPath, sanitizePlainText } from './assetPaths';

export const OG_BANNER_WIDTH = 1200;
export const OG_BANNER_HEIGHT = 630;
export const OG_LIVE_FILENAME = 'og-preview-live.jpg';
export const OG_LIVE_REPO_PATH = `public/${OG_LIVE_FILENAME}`;

export interface OgPreviewSelection {
  featuredTeacher: TeacherEntry | null;
  featuredTrees: TreeEntry[];
}

/**
 * Selects the hero portrait card (preferring "Lyndsey" or Pair #1) and two real
 * Christmas tree cards from the active roster for the 1200x630 OG share banner.
 */
export function selectOgPreviewFeaturedPairs(roster: RosterConfig): OgPreviewSelection {
  const teachers = roster.teachers || [];
  const trees = roster.trees || [];

  const lyndsey = teachers.find((t) => /\blyndsey\b/i.test(sanitizePlainText(t.name)));
  const featuredTeacher = lyndsey || teachers[0] || null;

  const treeById = new Map(trees.map((tr) => [tr.id, tr]));
  const activeTrees: TreeEntry[] = [];
  const seenTreeIds = new Set<string>();

  // Prefer active trees paired with teachers first
  for (const teacher of teachers) {
    const tree = treeById.get(teacher.assignedTreeId);
    if (tree && !seenTreeIds.has(tree.id)) {
      seenTreeIds.add(tree.id);
      activeTrees.push(tree);
    }
  }
  for (const tree of trees) {
    if (!seenTreeIds.has(tree.id)) {
      seenTreeIds.add(tree.id);
      activeTrees.push(tree);
    }
  }

  let featuredTrees: TreeEntry[] = [];
  if (activeTrees.length >= 2) {
    // Showcase 2 distinct real trees (preferring two different from each other)
    const nonHeroTrees = featuredTeacher
      ? activeTrees.filter((tr) => tr.id !== featuredTeacher.assignedTreeId)
      : activeTrees;
    if (nonHeroTrees.length >= 2) {
      featuredTrees = nonHeroTrees.slice(0, 2);
    } else {
      featuredTrees = activeTrees.slice(0, 2);
    }
  } else if (activeTrees.length === 1) {
    featuredTrees = [activeTrees[0], activeTrees[0]];
  }

  return {
    featuredTeacher,
    featuredTrees,
  };
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const isSameOriginOrData =
      src.startsWith('data:') ||
      src.startsWith('/') ||
      (typeof window !== 'undefined' && src.startsWith(window.location.origin));

    if (!isSameOriginOrData) {
      img.crossOrigin = 'anonymous';
    }

    const timeoutId = window.setTimeout(() => resolve(null), 8000);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  verticalFocus: number,
): void {
  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = w / Math.max(1, h);

  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * verticalFocus;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawAngledGameCard(params: {
  ctx: CanvasRenderingContext2D;
  img: HTMLImageElement | null;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  angleDeg: number;
  label: string;
  subBadge?: string;
  isHeroPortrait?: boolean;
}): void {
  const {
    ctx,
    img,
    centerX,
    centerY,
    width,
    height,
    angleDeg,
    label,
    subBadge,
    isHeroPortrait = false,
  } = params;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate((angleDeg * Math.PI) / 180);

  const x = -width / 2;
  const y = -height / 2;
  const radius = 18;
  const footerHeight = isHeroPortrait ? 62 : 48;

  // Card drop shadow
  ctx.save();
  ctx.shadowColor = isHeroPortrait ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = isHeroPortrait ? 34 : 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = isHeroPortrait ? 16 : 12;
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = '#171113';
  ctx.fill();
  ctx.restore();

  // Clip inside card
  ctx.save();
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();

  // Base fill
  ctx.fillStyle = '#150F12';
  ctx.fillRect(x, y, width, height);

  if (img) {
    drawCoverImage(
      ctx,
      img,
      x,
      y,
      width,
      height - footerHeight + 14,
      isHeroPortrait ? 0.16 : 0.45,
    );
  } else {
    const fallbackGrad = ctx.createLinearGradient(x, y, x, y + height);
    fallbackGrad.addColorStop(0, '#2B1713');
    fallbackGrad.addColorStop(1, '#150D10');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(x, y, width, height);
  }

  // Smooth bottom gradient fade into footer bar
  const fadeGrad = ctx.createLinearGradient(
    0,
    y + height - footerHeight - 44,
    0,
    y + height,
  );
  fadeGrad.addColorStop(0, 'rgba(20, 12, 14, 0)');
  fadeGrad.addColorStop(0.55, 'rgba(20, 12, 14, 0.92)');
  fadeGrad.addColorStop(1, '#140C0E');
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(x, y + height - footerHeight - 44, width, footerHeight + 44);

  // Corner festive badge on top-left
  if (subBadge) {
    const badgePadX = 12;
    ctx.font = '700 12px "Montserrat", sans-serif';
    const textW = ctx.measureText(subBadge.toUpperCase()).width;
    const badgeW = textW + badgePadX * 2;
    const badgeH = 26;
    drawRoundedRectPath(ctx, x + 12, y + 12, badgeW, badgeH, 13);
    ctx.fillStyle = isHeroPortrait ? '#D6336C' : '#F87B03';
    ctx.fill();
    ctx.fillStyle = isHeroPortrait ? '#FFFFFF' : '#0B0B0D';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(subBadge.toUpperCase(), x + 12 + badgePadX, y + 12 + badgeH / 2 + 0.5);
  }

  // Card footer text (teacher uppercase name or tree title)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFD180';
  ctx.font = `700 ${isHeroPortrait ? 14 : 12}px "Montserrat", sans-serif`;
  const starOffset = 16;
  ctx.fillText('✦', x + starOffset, y + height - footerHeight / 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `400 ${isHeroPortrait ? 30 : 22}px "Bebas Neue", sans-serif`;
  const cleanLabel = sanitizePlainText(label).toUpperCase() || 'CEROC';
  ctx.fillText(
    cleanLabel,
    x + starOffset + (isHeroPortrait ? 20 : 17),
    y + height - footerHeight / 2 + 1,
    width - 44,
  );

  ctx.restore();

  // Crisp Ceroc Orange card border
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.lineWidth = isHeroPortrait ? 3.5 : 2.5;
  ctx.strokeStyle = isHeroPortrait ? '#F87B03' : 'rgba(248, 123, 3, 0.82)';
  ctx.stroke();

  if (isHeroPortrait) {
    drawRoundedRectPath(ctx, x + 2.5, y + 2.5, width - 5, height - 5, radius - 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 209, 128, 0.45)';
    ctx.stroke();
  }

  ctx.restore();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let y = startY;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/**
 * Renders a live 1200x630 Open Graph preview banner onto an offscreen HTML5 <canvas>
 * using real uploaded images from the active lineup.
 */
export async function generateOgBannerDataUrl(
  roster: RosterConfig,
  bundledImagesByFilename?: Record<string, string>,
): Promise<string> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas OG preview generation requires a browser environment.');
  }

  // Wait briefly for Bebas Neue & Montserrat webfonts so canvas typography matches the UI
  try {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 1500)),
      ]);
    }
  } catch {
    // Ignore font readiness errors
  }

  const { featuredTeacher, featuredTrees } = selectOgPreviewFeaturedPairs(roster);
  const logoSrc =
    normalizeAssetPath(
      roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL,
      bundledImagesByFilename,
    ) || DEFAULT_BADGE_LOGO_URL;

  const tree1 = featuredTrees[0];
  const tree2 = featuredTrees[1] || featuredTrees[0];

  const [logoImg, teacherImg, tree1Img, tree2Img] = await Promise.all([
    loadCanvasImage(logoSrc),
    featuredTeacher
      ? loadCanvasImage(
          normalizeAssetPath(featuredTeacher.photoUrl, bundledImagesByFilename),
        )
      : Promise.resolve(null),
    tree1
      ? loadCanvasImage(normalizeAssetPath(tree1.photoUrl, bundledImagesByFilename))
      : Promise.resolve(null),
    tree2
      ? loadCanvasImage(normalizeAssetPath(tree2.photoUrl, bundledImagesByFilename))
      : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = OG_BANNER_WIDTH;
  canvas.height = OG_BANNER_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for OG preview image.');
  }

  // 1. Deep warm Ceroc festive dark gradient (#140A08 -> #26110C)
  const bgGrad = ctx.createLinearGradient(0, 0, OG_BANNER_WIDTH, OG_BANNER_HEIGHT);
  bgGrad.addColorStop(0, '#140A08');
  bgGrad.addColorStop(0.55, '#1D0D0A');
  bgGrad.addColorStop(1, '#26110C');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, OG_BANNER_WIDTH, OG_BANNER_HEIGHT);

  // Subtle warm champagne / orange / berry bokeh glows
  const drawGlow = (cx: number, cy: number, radius: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(20, 10, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, OG_BANNER_WIDTH, OG_BANNER_HEIGHT);
  };
  drawGlow(240, 140, 380, 'rgba(248, 123, 3, 0.17)');
  drawGlow(960, 290, 420, 'rgba(255, 209, 128, 0.16)');
  drawGlow(660, 560, 340, 'rgba(214, 51, 108, 0.14)');

  // Soft bokeh orbs
  const bokehDots: Array<[number, number, number, string]> = [
    [120, 540, 22, 'rgba(255, 209, 128, 0.08)'],
    [540, 88, 16, 'rgba(248, 123, 3, 0.11)'],
    [660, 150, 10, 'rgba(255, 255, 255, 0.09)'],
    [1135, 110, 26, 'rgba(255, 209, 128, 0.09)'],
    [1110, 550, 18, 'rgba(214, 51, 108, 0.12)'],
    [710, 545, 14, 'rgba(248, 123, 3, 0.1)'],
  ];
  for (const [bx, by, br, bc] of bokehDots) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = bc;
    ctx.fill();
  }

  // Subtle festive top fairy-light accent dots
  const fairyColors = ['#FFD180', '#F87B03', '#D6336C', '#FFFFFF'];
  for (let i = 0; i < 16; i++) {
    const fx = 44 + i * 74;
    const fy = 18 + (i % 2 === 0 ? 0 : 4);
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = fairyColors[i % fairyColors.length];
    ctx.globalAlpha = 0.72;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 2. Left Column Typography & Branding
  const leftX = 64;
  let cursorY = 72;

  // Brand lockup: Ceroc logo + "CEROC | CHRISTMAS PARTY GAME"
  if (logoImg) {
    const logoH = 54;
    const logoW = Math.round((logoImg.width / Math.max(1, logoImg.height)) * logoH);
    ctx.drawImage(logoImg, leftX, cursorY - 6, logoW, logoH);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFA956';
    ctx.font = '700 17px "Montserrat", sans-serif';
    ctx.fillText('CEROC  |  CHRISTMAS PARTY GAME', leftX + logoW + 18, cursorY + 21);
    cursorY += 84;
  } else {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFA956';
    ctx.font = '700 18px "Montserrat", sans-serif';
    ctx.fillText('CEROC  |  CHRISTMAS PARTY GAME', leftX, cursorY);
    cursorY += 46;
  }

  // Main Headline in Bebas Neue
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 72px "Bebas Neue", sans-serif';
  ctx.fillText('MATCH THE TEACHER', leftX, cursorY);
  cursorY += 70;
  ctx.fillText('TO THEIR', leftX, cursorY);
  cursorY += 70;

  ctx.save();
  ctx.shadowColor = 'rgba(248, 123, 3, 0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#F87B03';
  ctx.font = '400 84px "Bebas Neue", sans-serif';
  ctx.fillText('CHRISTMAS TREE', leftX, cursorY);
  ctx.restore();
  cursorY += 96;

  // Subtext
  ctx.fillStyle = '#EDE4DF';
  ctx.font = '500 22px "Montserrat", sans-serif';
  cursorY = wrapCanvasText(
    ctx,
    'Tap or drag each Ceroc teacher portrait onto their festive tree.',
    leftX,
    cursorY,
    540,
    31,
  );
  cursorY += 24;

  // Pill CTA ("Play Now") + "Spoiler-Free Score Card"
  const pillW = 154;
  const pillH = 48;
  drawRoundedRectPath(ctx, leftX, cursorY, pillW, pillH, 24);
  ctx.fillStyle = '#D6336C';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "Montserrat", sans-serif';
  ctx.fillText('Play Now', leftX + pillW / 2, cursorY + pillH / 2 + 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD180';
  ctx.font = '600 18px "Montserrat", sans-serif';
  ctx.fillText('✦  Spoiler-Free Score Card', leftX + pillW + 22, cursorY + pillH / 2 + 1);

  // 3. Right Side: 3 Angled Overlapping Rounded Game Cards
  // Back-left: real Christmas Tree #1
  drawAngledGameCard({
    ctx,
    img: tree1Img,
    centerX: 762,
    centerY: 282,
    width: 215,
    height: 300,
    angleDeg: -11,
    label: tree1?.label || 'Festive Tree #1',
    subBadge: 'Tree',
    isHeroPortrait: false,
  });

  // Back-right: real Christmas Tree #2
  drawAngledGameCard({
    ctx,
    img: tree2Img,
    centerX: 1046,
    centerY: 316,
    width: 215,
    height: 300,
    angleDeg: 10,
    label: tree2?.label || 'Festive Tree #2',
    subBadge: 'Tree',
    isHeroPortrait: false,
  });

  // Front-center: real featured portrait ("Lyndsey" or Pair #1)
  drawAngledGameCard({
    ctx,
    img: teacherImg,
    centerX: 904,
    centerY: 342,
    width: 248,
    height: 356,
    angleDeg: -1.5,
    label: featuredTeacher?.name || 'Ceroc Teacher',
    subBadge: 'Match Me',
    isHeroPortrait: true,
  });

  // 4. Crisp outer frame hairline
  ctx.strokeStyle = 'rgba(255, 209, 128, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, OG_BANNER_WIDTH - 2, OG_BANNER_HEIGHT - 2);

  return canvas.toDataURL('image/jpeg', 0.88);
}
