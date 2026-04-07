import { describe, expect, it } from 'vitest';

import { buildExportConfig } from './renderExport';

const baseContext = {
  fileName: 'clip.mp4',
  height: 720,
  transform: {
    area: [100, 50, 1280, 720] as [number, number, number, number],
    flipH: true,
    mute: false,
    reEncode: true,
    scale: 1,
    time: [2, 8] as [number, number],
  },
  videoDuration: 12,
  videoHeight: 1080,
  videoWidth: 1920,
  width: 1280,
  x: 100,
  y: 50,
};

describe('buildExportConfig', () => {
  it('builds an optimized GIF export pipeline', () => {
    const config = buildExportConfig('gif', baseContext);

    expect(config.outputName).toBe('output.gif');
    expect(config.downloadName).toBe('cropped.gif');
    expect(config.mimeType).toBe('image/gif');
    expect(config.args).toContain('-filter_complex');
    expect(config.args.join(' ')).toContain('palettegen=max_colors=128');
    expect(config.args.join(' ')).toContain('paletteuse=dither=sierra2_4a');
    expect(config.args.join(' ')).toContain('fps=12');
    expect(config.args.join(' ')).toContain('min(720,iw)');
    expect(config.command).toContain('output.gif');
  });

  it('keeps MP4 export on libx264 by default', () => {
    const config = buildExportConfig('mp4', baseContext);

    expect(config.outputName).toBe('output.mp4');
    expect(config.downloadName).toBe('cropped.mp4');
    expect(config.args).toContain('-c:v');
    expect(config.args).toContain('libx264');
    expect(config.command).toContain('output.mp4');
  });
});
