import fs from 'node:fs';
import path from 'node:path';

const outputDir = path.join(process.cwd(), 'public', 'images', 'ppdt');
fs.mkdirSync(outputDir, { recursive: true });

for (let i = 1; i <= 200; i += 1) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>
  <defs>
    <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0%' stop-color='#1f2937'/>
      <stop offset='100%' stop-color='#0f172a'/>
    </linearGradient>
  </defs>
  <rect width='100%' height='100%' fill='url(#g)'/>
  <g>
    <circle cx='400' cy='300' r='140' fill='none' stroke='#334155' stroke-width='4'/>
    <rect x='160' y='160' width='200' height='120' rx='8' ry='8' fill='none' stroke='#475569' stroke-width='3'/>
    <rect x='480' y='360' width='160' height='90' rx='8' ry='8' fill='none' stroke='#475569' stroke-width='3'/>
    <line x1='260' y1='220' x2='560' y2='405' stroke='#64748b' stroke-width='2' stroke-dasharray='6 6'/>
  </g>
  <text x='50%' y='50%' fill='#e5e7eb' font-size='48' dominant-baseline='middle' text-anchor='middle' font-family='system-ui, sans-serif'>PPDT Image ${i}</text>
</svg>`;
  const fileName = `img-${String(i).padStart(3, '0')}.svg`;
  fs.writeFileSync(path.join(outputDir, fileName), svg, 'utf8');
}

console.log('Generated 200 placeholder PPDT SVG images at public/images/ppdt');

