// 產生系統匣與應用程式圖示（長條圖造型，與設計稿標誌一致）
// 用法：npm run icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUTPUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'resources');

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const createChunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
};

const encodePng = (size, pixelList) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y += 1) {
    raw[y * (size * 4 + 1)] = 0;
    pixelList.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    createChunk('IHDR', header),
    createChunk('IDAT', deflateSync(raw)),
    createChunk('IEND', Buffer.alloc(0)),
  ]);
};

const hexToRgb = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

/**
 * 畫出長條圖示
 * @param {number} size - 邊長（px）
 * @param {{ barColor: string, background?: string }} style - 長條顏色與可選的圓角底色
 */
const drawIcon = (size, { barColor, background }) => {
  const pixelList = Buffer.alloc(size * size * 4);
  const setPixel = (x, y, [r, g, b], alpha = 255) => {
    const offset = (y * size + x) * 4;
    pixelList.set([r, g, b, alpha], offset);
  };

  if (background) {
    const radius = size * 0.22;
    const color = hexToRgb(background);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const dx = Math.max(radius - x - 0.5, x + 0.5 - (size - radius), 0);
        const dy = Math.max(radius - y - 0.5, y + 0.5 - (size - radius), 0);
        if (dx * dx + dy * dy <= radius * radius) setPixel(x, y, color);
      }
    }
  }

  // 24 格座標系中的四根長條：x 中心與頂端 y，底端統一在 y=19
  const barList = [[4, 12], [9, 7], [14, 14], [19, 4]];
  const padding = background ? size * 0.16 : 0;
  const scale = (size - padding * 2) / 24;
  const halfWidth = Math.max(1, 1.6 * scale);
  const color = hexToRgb(barColor);

  barList.forEach(([centerX, top]) => {
    const left = Math.round(padding + centerX * scale - halfWidth);
    const right = Math.round(padding + centerX * scale + halfWidth);
    const topY = Math.round(padding + top * scale);
    const bottomY = Math.round(padding + 20 * scale);
    for (let y = topY; y < bottomY; y += 1) {
      for (let x = left; x < right; x += 1) setPixel(x, y, color);
    }
  });

  return encodePng(size, pixelList);
};

mkdirSync(OUTPUT_DIR, { recursive: true });
const iconList = [
  ['tray-icon.png', 32, { barColor: '#4FD1E8' }],
  ['trayTemplate.png', 16, { barColor: '#000000' }],
  ['trayTemplate@2x.png', 32, { barColor: '#000000' }],
  ['app-icon.png', 512, { barColor: '#4FD1E8', background: '#0E1117' }],
];
iconList.forEach(([name, size, style]) => {
  writeFileSync(join(OUTPUT_DIR, name), drawIcon(size, style));
  console.log(`已產生 resources/${name}（${size}×${size}）`);
});
