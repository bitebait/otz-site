import logo from '../assets/otz-logo-dark-r1.svg?raw';
import sharp from 'sharp';

export async function GET() {
  // Bundled at build time. import.meta.url points at dist/ and cannot see src/assets.
  const wordmark = logo.replace(/<text\b[\s\S]*?<\/text>/g, '').replace('0 0 212 90', '0 0 212 74').replace('height="90"', 'height="74"');
  const mark = await sharp(Buffer.from(wordmark)).resize({ width: 640 }).png().toBuffer();
  const graphic = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: '#111317' },
  }).composite([{ input: mark, gravity: 'centre' }]).png().toBuffer();
  return new Response(new Uint8Array(graphic), { headers: { 'Content-Type': 'image/png' } });
}
