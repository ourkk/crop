import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-use-pointer-drag', () => ({
  usePointerDrag: () => ({
    dragProps: () => ({}),
    dragState: undefined,
  }),
}));

import { VideoTrim } from './VideoTrim';

function createVideo() {
  const video = document.createElement('video');

  Object.defineProperty(video, 'currentTime', {
    configurable: true,
    value: 12,
    writable: true,
  });
  Object.defineProperty(video, 'duration', {
    configurable: true,
    value: 120,
  });
  Object.defineProperty(video, 'paused', {
    configurable: true,
    value: true,
  });
  Object.defineProperty(video, 'play', {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(video, 'pause', {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(video, 'addEventListener', {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(video, 'removeEventListener', {
    configurable: true,
    value: vi.fn(),
  });

  return video;
}

describe('VideoTrim', () => {
  it('renders custom toolbar controls beside the zoom button', () => {
    const markup = renderToStaticMarkup(
      <VideoTrim
        labels={{
          duration: 'Length',
          help: 'Scroll to zoom',
          trim: 'Trim',
        }}
        onChange={vi.fn()}
        toolbarControls={<button type="button">Play</button>}
        video={createVideo()}
      />,
    );

    expect(markup).toContain('1.0x');
    expect(markup).toContain('trim-toolbar-actions');
    expect(markup).toContain('Play');
    expect(markup).toContain('Length');
    expect(markup).toContain('Trim');
  });
});
