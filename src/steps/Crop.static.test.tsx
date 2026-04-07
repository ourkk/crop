import fs from 'node:fs';
import path from 'node:path';

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockStore } = vi.hoisted(() => {
  const video = {
    paused: true,
    muted: false,
    videoWidth: 1920,
    videoHeight: 1080,
    play: vi.fn(),
    pause: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  return {
    mockStore: {
      language: 'en',
      t: (key: string) =>
        (
          {
            appLanguage: 'Language',
            back: 'Back',
            duration: 'Length',
            editor: 'Editor',
            editorHint: 'Review the crop, then submit when ready',
            flipH: 'Flip H',
            flipV: 'Flip V',
            languageEnglish: 'English',
            languageThai: 'Thai',
            mute: 'Mute',
            noVideoSelected: 'No video selected',
            pause: 'Pause',
            play: 'Play',
            ratio: 'Ratio',
            ratioFree: 'Free',
            reset: 'Reset',
            submit: 'Submit',
            trim: 'Trim',
            trimHelp: 'Scroll to zoom',
            unmute: 'Unmute',
          } as Record<string, string>
        )[key] ?? key,
      video,
      step: 1,
      transform: { mute: false },
      reset: vi.fn(),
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
  VideoTrim: ({ toolbarControls }: { toolbarControls?: React.ReactNode }) =>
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
    BsCheck: Icon,
    BsPause: Icon,
    BsPlay: Icon,
    BsSymmetryHorizontal: Icon,
    BsSymmetryVertical: Icon,
    BsVolumeMute: Icon,
    BsVolumeUp: Icon,
  };
});

import uiSelectStyles from '../components/ui/Select.module.scss';
import styles from './Crop.module.scss';
import { Crop } from './Crop';

afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

describe('Crop static layout', () => {
  it('keeps the themed ratio select class after moving controls beside zoom', () => {
    const container = document.createElement('div');

    document.body.appendChild(container);
    container.innerHTML = renderToStaticMarkup(React.createElement(Crop));

    const select = container.querySelector(
      '[data-testid="ratio-select"]',
    ) as HTMLSelectElement | null;

    expect(select).not.toBeNull();
    expect(select?.className).toContain(uiSelectStyles.select);
    expect(select?.className).toContain(styles.toolbarSelectInput);

    container.remove();
  });

  it('defines dark theme colors for the ratio dropdown', () => {
    const source = fs.readFileSync(
      path.resolve('src/components/ui/Select.module.scss'),
      'utf8',
    );

    expect(source).toContain('.select');
    expect(source).toContain('color-scheme: dark;');
    expect(source).toContain('color: #e7edf3;');
    expect(source).toContain('background: #121821;');
  });
});
