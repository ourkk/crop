import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { VideoCrop } from '../src/components/VideoCrop';
import type { VideoTransform } from '../src/types';

vi.mock('react-use-pointer-drag', () => ({
  usePointerDrag: () => ({
    dragProps: () => ({}),
  }),
}));

let observedSize = { width: 0, height: 0 };

class ResizeObserverMock {
  private readonly callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe(target: Element) {
    this.callback(
      [
        {
          contentRect: {
            width: observedSize.width,
            height: observedSize.height,
          } as DOMRectReadOnly,
          target,
        } as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }

  disconnect() {}

  unobserve() {}
}

function createVideo(videoWidth: number, videoHeight: number) {
  const video = document.createElement('video');

  Object.defineProperty(video, 'videoWidth', {
    configurable: true,
    value: videoWidth,
  });
  Object.defineProperty(video, 'videoHeight', {
    configurable: true,
    value: videoHeight,
  });
  Object.defineProperty(video, 'paused', {
    configurable: true,
    value: true,
  });
  Object.defineProperty(video, 'readyState', {
    configurable: true,
    value: 4,
  });

  return video;
}

function renderVideoCrop(
  videoWidth: number,
  videoHeight: number,
  transform: VideoTransform = {},
) {
  const container = document.createElement('div');
  const root = createRoot(container);

  document.body.appendChild(container);

  act(() => {
    root.render(
      <VideoCrop
        onChange={vi.fn()}
        ratioName="free"
        transform={transform}
        video={createVideo(videoWidth, videoHeight)}
      />,
    );
  });

  return {
    container,
    unmount() {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => observedSize.width,
  });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => observedSize.height,
  });

  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    reset: vi.fn(),
    clearRect: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    drawImage: vi.fn(),
    filter: 'none',
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;

  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1),
  );
});

afterEach(() => {
  document.body.innerHTML = '';
  observedSize = { width: 0, height: 0 };
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('VideoCrop', () => {
  it('fits landscape preview to available width', () => {
    observedSize = { width: 500, height: 300 };

    const view = renderVideoCrop(1920, 1080);

    const canvas = view.container.querySelector(
      '[data-testid="preview-canvas"]',
    ) as HTMLCanvasElement | null;
    const viewport = view.container.querySelector(
      '[data-testid="crop-viewport"]',
    ) as HTMLDivElement | null;

    expect(canvas).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(Number.parseFloat(canvas!.style.width)).toBeCloseTo(500);
    expect(Number.parseFloat(canvas!.style.height)).toBeCloseTo(281.25);
    expect(Number.parseFloat(viewport!.style.width)).toBeCloseTo(500);
    expect(Number.parseFloat(viewport!.style.height)).toBeCloseTo(281.25);

    view.unmount();
  });

  it('fits portrait preview and keeps crop overlay aligned', () => {
    observedSize = { width: 300, height: 500 };

    const view = renderVideoCrop(1080, 1920, {
      area: [100, 200, 400, 600],
    });

    const canvas = view.container.querySelector(
      '[data-testid="preview-canvas"]',
    ) as HTMLCanvasElement | null;
    const box = view.container.querySelector(
      '[data-testid="crop-box"]',
    ) as HTMLDivElement | null;

    expect(canvas).not.toBeNull();
    expect(box).not.toBeNull();
    expect(Number.parseFloat(canvas!.style.width)).toBeCloseTo(281.25);
    expect(Number.parseFloat(canvas!.style.height)).toBeCloseTo(500);
    expect(Number.parseFloat(box!.style.left)).toBeCloseTo(26.0416666667);
    expect(Number.parseFloat(box!.style.top)).toBeCloseTo(52.0833333333);
    expect(Number.parseFloat(box!.style.width)).toBeCloseTo(104.1666666667);
    expect(Number.parseFloat(box!.style.height)).toBeCloseTo(156.25);

    view.unmount();
  });
});

