import sharp from 'sharp';

type PosterJob = {
  kind: 'poster';
  source: string;
  extract: { left: number; top: number; width: number; height: number };
  resizeWidth?: number;
};

type Job = { kind: 'cli'; width: number } | PosterJob;

const jobs: Record<string, Job> = {
  'S1-cli-r1': { kind: 'cli', width: 960 },
  'S1-cli-large-r1': { kind: 'cli', width: 1200 },
  'V1-check-poster-r2': {
    kind: 'poster',
    source: 'src/assets/media/V1-check-r1-poster.webp',
    extract: { left: 28, top: 88, width: 1224, height: 356 },
  },
  'V2-fixcase-poster-r2': {
    kind: 'poster',
    source: 'src/assets/media/V2-fixcase-r1-poster.webp',
    extract: { left: 28, top: 88, width: 1224, height: 462 },
  },
  'V3-boot-poster-r2': {
    kind: 'poster',
    source: 'src/assets/media/V3-boot-r1-poster.webp',
    extract: { left: 28, top: 88, width: 1080, height: 310 },
    resizeWidth: 1200,
  },
};

const cliBg = { r: 13, g: 17, b: 23, alpha: 1 };
const posterBg = { r: 17, g: 19, b: 23, alpha: 1 };

export function getStaticPaths() {
  return Object.keys(jobs).map((preview) => ({ params: { preview }, props: { preview } }));
}

async function poster(job: PosterJob) {
  const resized = sharp(job.source).extract(job.extract);
  const fitted = job.resizeWidth ? resized.resize({ width: job.resizeWidth }) : resized;
  const { data, info } = await fitted.toBuffer({ resolveWithObject: true });
  const padX = Math.max(0, Math.floor((1280 - info.width) / 2));
  const top = Math.max(0, Math.min(24, 720 - info.height));
  return sharp(data)
    .extend({
      top,
      bottom: 720 - info.height - top,
      left: padX,
      right: 1280 - info.width - padX,
      background: posterBg,
    })
    .webp({ quality: 82 })
    .toBuffer();
}

export async function GET({ props }: { props: { preview: string } }) {
  const job = jobs[props.preview];
  const preview = job.kind === 'cli'
    ? await sharp('public/media/otz-cli-r1.png')
      .extract({ left: 0, top: 84, width: 1200, height: 660 })
      .extend({ bottom: 20, background: cliBg })
      .resize({ width: job.width })
      .webp({ quality: 86 })
      .toBuffer()
    : await poster(job);
  return new Response(new Uint8Array(preview), { headers: { 'Content-Type': 'image/webp' } });
}
