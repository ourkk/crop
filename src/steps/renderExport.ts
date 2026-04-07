import type { VideoTransform } from '../types';

export type ExportFormat = 'gif' | 'mp4';

interface ExportContext {
  fileName?: string;
  height: number;
  transform: VideoTransform;
  videoDuration: number;
  videoHeight: number;
  videoWidth: number;
  width: number;
  x: number;
  y: number;
}

interface ExportConfig {
  args: string[];
  command: string;
  downloadName: string;
  mimeType: string;
  outputName: string;
}

const GIF_FPS = 12;
const GIF_MAX_EDGE = 720;
const GIF_MAX_COLORS = 128;

function getBaseFilters(context: ExportContext) {
  const filters: string[] = [];
  const { area, flipH, flipV, scale = 1 } = context.transform;

  if (flipH) {
    filters.push('hflip');
  }

  if (flipV) {
    filters.push('vflip');
  }

  if (scale !== 1) {
    filters.push(
      `scale=${Math.trunc((context.videoWidth * scale) / 2) * 2}:${
        Math.trunc((context.videoHeight * scale) / 2) * 2
      }`,
    );
  }

  if (
    area &&
    (area[0] !== 0 || area[1] !== 0 || area[2] !== 1 || area[3] !== 1)
  ) {
    filters.push(`crop=${context.width}:${context.height}:${context.x}:${context.y}`);
  }

  return filters;
}

function appendTimeArgs(args: string[], transform: VideoTransform, duration: number) {
  if (!transform.time) {
    return;
  }

  let start = 0;
  if (transform.time[0] > 0) {
    start = transform.time[0];
    args.push('-ss', `${start}`);
  }

  if (transform.time[1] < duration) {
    args.push('-t', `${transform.time[1] - start}`);
  }
}

function buildMp4Export(context: ExportContext): ExportConfig {
  const args: string[] = [];
  const filters = getBaseFilters(context);

  if (filters.length > 0) {
    args.push('-vf', filters.join(','));
  }

  appendTimeArgs(args, context.transform, context.videoDuration);

  if (context.transform.reEncode ?? true) {
    args.push('-c:v', 'libx264', '-preset', 'veryfast');
  } else {
    args.push('-c:v', 'copy');
  }

  if (context.transform.mute) {
    args.push('-an');
  } else {
    args.push('-c:a', 'copy');
  }

  const outputName = 'output.mp4';
  const inputFile = context.fileName || 'input.mp4';

  return {
    args,
    command: `ffmpeg -i "${inputFile}" ${args.join(' ')} ${outputName}`,
    downloadName: 'cropped.mp4',
    mimeType: 'video/mp4',
    outputName,
  };
}

function buildGifFilter(filters: string[]) {
  const pipeline = [...filters];

  pipeline.push(`fps=${GIF_FPS}`);
  pipeline.push(
    `scale='if(gte(iw,ih),min(${GIF_MAX_EDGE},iw),-1)':'if(gte(iw,ih),-1,min(${GIF_MAX_EDGE},ih))':flags=lanczos`,
  );

  const source = pipeline.join(',');
  return `${source},split[s0][s1];[s0]palettegen=max_colors=${GIF_MAX_COLORS}:stats_mode=diff[p];[s1][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`;
}

function buildGifExport(context: ExportContext): ExportConfig {
  const args: string[] = [];
  const filters = getBaseFilters(context);

  appendTimeArgs(args, context.transform, context.videoDuration);

  args.push(
    '-filter_complex',
    buildGifFilter(filters),
    '-loop',
    '0',
    '-an',
    '-gifflags',
    '-offsetting',
  );

  const outputName = 'output.gif';
  const inputFile = context.fileName || 'input.mp4';

  return {
    args,
    command: `ffmpeg -i "${inputFile}" ${args.join(' ')} ${outputName}`,
    downloadName: 'cropped.gif',
    mimeType: 'image/gif',
    outputName,
  };
}

export function buildExportConfig(
  format: ExportFormat,
  context: ExportContext,
): ExportConfig {
  return format === 'gif' ? buildGifExport(context) : buildMp4Export(context);
}

