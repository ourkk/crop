import { runInAction } from 'mobx';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { delMock, getMock, setMock } = vi.hoisted(() => ({
  delMock: vi.fn(),
  getMock: vi.fn(),
  setMock: vi.fn(),
}));

vi.mock('@ffmpeg/ffmpeg', () => ({
  FFmpeg: class {
    deleteFile = vi.fn();
    exec = vi.fn();
    load = vi.fn();
    on = vi.fn();
    readFile = vi.fn();
    terminate = vi.fn();
    writeFile = vi.fn();
  },
}));

vi.mock('idb-keyval', () => ({
  del: delMock,
  get: getMock,
  set: setMock,
}));

import {
  MainStore,
  PREFERENCES_STORAGE_KEY,
  SESSION_FILE_KEY,
  SESSION_STORAGE_KEY,
} from './main';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('MainStore', () => {
  it('persists the current file step and transform to localStorage', async () => {
    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoLoadPreferences: false,
      autoRestore: false,
    });
    const file = new File(['video'], 'clip.mp4', { type: 'video/mp4' });

    runInAction(() => {
      store.file = file;
      store.step = 2;
      store.transform = {
        mute: true,
        time: [1, 4],
      };
    });

    await Promise.resolve();

    expect(
      JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null'),
    ).toEqual({
      step: 2,
      transform: {
        mute: true,
        time: [1, 4],
      },
      version: 1,
    });
  });

  it('restores the saved file with the persisted export step', async () => {
    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoLoadPreferences: false,
      autoRestore: false,
    });
    const file = new File(['saved'], 'saved.mp4', { type: 'video/mp4' });

    getMock.mockResolvedValue(file);

    const loadSpy = vi
      .spyOn(store, 'loadVideo')
      .mockImplementation(async () => undefined);

    await store.restoreSession({
      step: 2,
      transform: { flipH: true },
      version: 1,
    });

    expect(getMock).toHaveBeenCalledWith(SESSION_FILE_KEY);
    expect(loadSpy).toHaveBeenCalledWith(file, {
      persistFile: false,
      restoreHydration: true,
      targetStep: 2,
      transform: { flipH: true },
    });
  });

  it('clears the persisted session when choosing a new file', async () => {
    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoLoadPreferences: false,
      autoRestore: false,
    });
    const pause = vi.fn();
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        step: 2,
        transform: { mute: true },
        version: 1,
      }),
    );

    runInAction(() => {
      store.file = new File(['video'], 'clip.mp4', { type: 'video/mp4' });
      store.outputUrl = 'blob:output';
      store.step = 2;
      store.video = {
        pause,
      } as unknown as HTMLVideoElement;
    });

    await store.selectNewFile();

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(delMock).toHaveBeenCalledWith(SESSION_FILE_KEY);
    expect(pause).toHaveBeenCalled();
    expect(revokeSpy).toHaveBeenCalledWith('blob:output');
    expect(store.file).toBeUndefined();
    expect(store.step).toBe(0);
  });

  it('saves the selected file into IndexedDB when loading a video', async () => {
    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoLoadPreferences: false,
      autoRestore: false,
    });
    const sourceFile = new File(['video'], 'clip.mp4', { type: 'video/mp4' });
    const listeners = new Map<string, EventListener>();
    const originalCreateElement = document.createElement.bind(document);
    const video = originalCreateElement('video');

    vi.spyOn(document, 'createElement').mockImplementation(tagName => {
      if (tagName !== 'video') {
        return originalCreateElement(tagName);
      }

      Object.defineProperty(video, 'canPlayType', {
        configurable: true,
        value: vi.fn(() => 'probably'),
      });
      Object.defineProperty(video, 'pause', {
        configurable: true,
        value: vi.fn(),
      });
      Object.defineProperty(video, 'muted', {
        configurable: true,
        value: false,
        writable: true,
      });

      video.addEventListener = vi.fn((eventName, listener) => {
        listeners.set(eventName, listener as EventListener);
      });
      video.removeEventListener = vi.fn();

      return video;
    });

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:input');

    await store.loadVideo(sourceFile);

    listeners.get('loadedmetadata')?.(new Event('loadedmetadata'));
    listeners.get('canplay')?.(new Event('canplay'));

    expect(setMock).toHaveBeenCalledWith(SESSION_FILE_KEY, sourceFile);
    expect(store.step).toBe(1);
    expect(store.hydrated).toBe(true);
  });

  it('persists the selected language to IndexedDB', async () => {
    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoLoadPreferences: false,
      autoRestore: false,
    });

    store.setLanguage('th');
    await Promise.resolve();

    expect(setMock).toHaveBeenCalledWith(PREFERENCES_STORAGE_KEY, {
      language: 'th',
      version: 1,
    });
  });

  it('restores the saved language on startup', async () => {
    getMock.mockImplementation(async key => {
      if (key === PREFERENCES_STORAGE_KEY) {
        return {
          language: 'th',
          version: 1,
        };
      }

      return undefined;
    });

    const store = new MainStore({
      autoLoadFfmpeg: false,
      autoRestore: false,
    });

    expect(store.hydrated).toBe(false);

    await Promise.resolve();
    await Promise.resolve();

    expect(store.language).toBe('th');
    expect(store.hydrated).toBe(true);
  });
});
