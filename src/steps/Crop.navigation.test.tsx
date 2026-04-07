import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockStore } = vi.hoisted(() => {
  const video = {
    paused: true,
    muted: false,
    videoHeight: 1080,
    videoWidth: 1920,
    play: vi.fn(),
    pause: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  return {
    mockStore: {
      goToExport: vi.fn(),
      reset: vi.fn(),
      selectNewFile: vi.fn(() => Promise.resolve()),
      transform: { mute: false },
      video,
    },
  };
});

vi.mock('mobx-react-lite', () => ({
  observer: <T extends React.FC>(component: T) => component,
}));

vi.mock('../stores/main', () => ({
  mainStore: mockStore,
}));

vi.mock('../components/VideoCrop', () => ({
  VideoCrop: () => React.createElement('div', { 'data-testid': 'video-crop' }),
}));

vi.mock('../components/VideoTrim', () => ({
  VideoTrim: ({
    toolbarControls,
  }: {
    toolbarControls?: React.ReactNode;
  }) =>
    React.createElement(
      'div',
      { 'data-testid': 'video-trim' },
      toolbarControls,
    ),
}));

vi.mock('react-icons/bs', () => {
  const Icon = () => React.createElement('span');

  return {
    BsArrowCounterclockwise: Icon,
    BsArrowLeft: Icon,
    BsCheck: Icon,
    BsPause: Icon,
    BsPlay: Icon,
    BsSymmetryHorizontal: Icon,
    BsSymmetryVertical: Icon,
    BsVolumeMute: Icon,
    BsVolumeUp: Icon,
  };
});

import { Crop } from './Crop';

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('Crop navigation', () => {
  it('routes back to file selection and submit through store actions', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    document.body.appendChild(container);

    act(() => {
      root.render(React.createElement(Crop));
    });

    const backButton = Array.from(container.querySelectorAll('button')).find(
      button => button.textContent?.includes('Back'),
    );
    const submitButton = Array.from(container.querySelectorAll('button')).find(
      button => button.textContent?.includes('Submit'),
    );

    expect(backButton).toBeDefined();
    expect(submitButton).toBeDefined();

    act(() => {
      backButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    act(() => {
      submitButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(mockStore.selectNewFile).toHaveBeenCalledTimes(1);
    expect(mockStore.goToExport).toHaveBeenCalledTimes(1);

    act(() => {
      root.unmount();
    });
  });

  it('toggles play and pause with the spacebar shortcut', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    document.body.appendChild(container);

    act(() => {
      root.render(React.createElement(Crop));
    });

    mockStore.video.paused = true;
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          code: 'Space',
        }),
      );
    });

    mockStore.video.paused = false;
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          code: 'Space',
        }),
      );
    });

    expect(mockStore.video.play).toHaveBeenCalledTimes(1);
    expect(mockStore.video.pause).toHaveBeenCalledTimes(1);

    act(() => {
      root.unmount();
    });
  });
});
