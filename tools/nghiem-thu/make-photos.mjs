// Makes the made-up photos the guide uploads: drawn bikes and "test" papers, no real person or document.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { PHOTOS as OUT } from './paths.mjs';

mkdirSync(OUT, { recursive: true });

function scooter({ body, accent, bg1, bg2, label, flip = false }) {
  const t = flip ? 'translate(1600,0) scale(-1,1)' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
  <rect width="1600" height="1200" fill="url(#g)"/>
  <rect y="900" width="1600" height="300" fill="#00000014"/>
  <ellipse cx="800" cy="960" rx="560" ry="40" fill="#00000030"/>
  <g transform="${t}">
    <circle cx="430" cy="840" r="120" fill="#222"/><circle cx="430" cy="840" r="62" fill="#9aa0a6"/>
    <circle cx="1170" cy="840" r="120" fill="#222"/><circle cx="1170" cy="840" r="62" fill="#9aa0a6"/>
    <path d="M330 760 Q360 600 560 590 L900 600 Q960 520 1010 430 L1080 300 L1140 310 L1090 470 Q1060 560 1120 640 Q1230 700 1250 790 L1050 790 Q1000 700 900 720 L600 760 Q520 700 430 700 Q370 710 330 760 Z" fill="${body}"/>
    <path d="M520 560 Q600 500 860 520 L880 580 L540 590 Z" fill="#1d1d1f"/>
    <rect x="1070" y="250" width="150" height="26" rx="13" fill="#1d1d1f"/>
    <path d="M1150 360 L1230 380 L1220 430 L1140 420 Z" fill="${accent}"/>
    <rect x="600" y="650" width="300" height="28" rx="14" fill="${accent}" opacity="0.85"/>
  </g>
  <text x="800" y="1110" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="#1d1d1f" text-anchor="middle">${label}</text>
</svg>`;
}

function paper({ title, lines, stamp }) {
  const rows = lines
    .map(
      (line, i) =>
        `<text x="200" y="${420 + i * 90}" font-family="Arial, sans-serif" font-size="48" fill="#333">${line}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
  <rect width="1600" height="1200" fill="#6b5b4d"/>
  <rect x="120" y="80" width="1360" height="1040" rx="12" fill="#fbfaf6"/>
  <text x="800" y="260" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="#1d1d1f" text-anchor="middle">${title}</text>
  ${rows}
  <g transform="rotate(-14 1100 900)"><rect x="840" y="820" width="560" height="150" rx="16" fill="none" stroke="#c0111f" stroke-width="10"/>
  <text x="1120" y="920" font-family="Arial, sans-serif" font-size="80" font-weight="700" fill="#c0111f" text-anchor="middle">${stamp}</text></g>
</svg>`;
}

function odometer(km) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
  <rect width="1600" height="1200" fill="#2b2d31"/>
  <circle cx="800" cy="600" r="460" fill="#111" stroke="#555" stroke-width="16"/>
  <rect x="470" y="660" width="660" height="150" rx="14" fill="#cfe3c8"/>
  <text x="800" y="770" font-family="Consolas, monospace" font-size="120" font-weight="700" fill="#1d1d1f" text-anchor="middle">${km}</text>
  <text x="800" y="500" font-family="Arial, sans-serif" font-size="64" fill="#eee" text-anchor="middle">km</text>
  <text x="800" y="1150" font-family="Arial, sans-serif" font-size="44" fill="#aaa" text-anchor="middle">Ảnh thử, không phải ảnh thật</text>
</svg>`;
}

const files = {
  'mau-lead.jpg': scooter({
    body: '#f4f4f2',
    accent: '#c0111f',
    bg1: '#dfe9f3',
    bg2: '#f7f7f7',
    label: 'Honda Lead 125 (ảnh minh hoạ)',
  }),
  'mau-vision.jpg': scooter({
    body: '#c0111f',
    accent: '#1d1d1f',
    bg1: '#f3e7df',
    bg2: '#f7f7f7',
    label: 'Honda Vision 110 (ảnh minh hoạ)',
  }),
  'xe-truoc.jpg': scooter({
    body: '#f4f4f2',
    accent: '#c0111f',
    bg1: '#e6e6e6',
    bg2: '#cfcfcf',
    label: 'Xe phía trước (ảnh thử)',
  }),
  'xe-sau.jpg': scooter({
    body: '#f4f4f2',
    accent: '#c0111f',
    bg1: '#e6e6e6',
    bg2: '#cfcfcf',
    label: 'Xe phía sau (ảnh thử)',
    flip: true,
  }),
  'xe-trai.jpg': scooter({
    body: '#f4f4f2',
    accent: '#c0111f',
    bg1: '#e6e6e6',
    bg2: '#cfcfcf',
    label: 'Xe bên trái (ảnh thử)',
  }),
  'xe-phai.jpg': scooter({
    body: '#f4f4f2',
    accent: '#c0111f',
    bg1: '#e6e6e6',
    bg2: '#cfcfcf',
    label: 'Xe bên phải (ảnh thử)',
    flip: true,
  }),
  'hop-dong.jpg': paper({
    title: 'HỢP ĐỒNG THUÊ XE',
    lines: ['Số: 000123', 'Bên thuê: Anna Weber', 'Xe: Honda Lead 125'],
    stamp: 'BẢN THỬ',
  }),
  'giay-to.jpg': paper({
    title: 'GIẤY TỜ THỬ',
    lines: ['Không phải hộ chiếu thật', 'Họ tên: Anna Weber', 'Số: E0000001'],
    stamp: 'BẢN THỬ',
  }),
  'dong-ho-km.jpg': odometer('001200'),
  'tin-nhan.jpg': paper({
    title: 'TIN NHẮN KHÁCH',
    lines: ['"Cho em thuê thêm 2 ngày nhé"', 'WhatsApp, 16/12'],
    stamp: 'BẢN THỬ',
  }),
};

for (const [name, svg] of Object.entries(files)) {
  const buffer = await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
  writeFileSync(path.join(OUT, name), buffer);
  console.log(name, buffer.length);
}
