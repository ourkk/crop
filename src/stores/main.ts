import { FFmpeg } from '@ffmpeg/ffmpeg';
import { makeAutoObservable, reaction, runInAction } from 'mobx';
import { del, get, set } from 'idb-keyval';

import { VideoTransform } from '../types';

type AppStep = 0 | 1 | 2;

interface PersistedSession {
  step: 1 | 2;
  transform: VideoTransform;
  version: 1;
}

interface LoadVideoOptions {
  persistFile?: boolean;
  targetStep?: 1 | 2;
  transform?: VideoTransform;
}

interface MainStoreOptions {
  autoLoadFfmpeg?: boolean;
  autoRestore?: boolean;
}

const canUseMT =
  import.meta.env.VITE_ENABLE_MT === '1' && 'SharedArrayBuffer' in window;
const ffmpegVersion = '0.12.10';
const ffmpegName = canUseMT ? 'core-mt' : 'core';
const ffmpegWorker = canUseMT ? 'ffmpeg-core.worker.js' : undefined;
const ffmpegBaseURL = `https://unpkg.com/@ffmpeg/${ffmpegName}@${ffmpegVersion}/dist/esm`;
const SESSION_STORAGE_KEY = 'tool-crop:session';
const SESSION_FILE_KEY = 'tool-crop:file';
const SESSION_VERSION = 1;
const isBrowser = typeof window !== 'undefined';
const isTestEnvironment =
  typeof globalThis === 'object' &&
  !!(globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.VITEST;

async function retrieveBlob(
  url: string,
  type: string,
  onProgress?: (progress: number) => void,
) {
  let buffer = await get(url);
  if (!buffer) {
    const response = await fetch(url);
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error(`Unable to fetch: ${url}`);
    }

    const contentLength = +response.headers.get('Content-Length')!;
    let receivedLength = 0;
    const chunks = [];

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      chunks.push(value);
      receivedLength += value.length;
      onProgress?.(receivedLength / contentLength);
    }

    buffer = await new Blob(chunks).arrayBuffer();

    try {
      set(url, buffer);
      console.log(`Saved to IndexedDB: ${url}`);
    } catch {
      //
    }
  } else {
    console.log(`Loaded from IndexedDB: ${url}`);
  }

  const blob = new Blob([buffer], { type });
  return URL.createObjectURL(blob);
}

class FfmpegStore {
  loaded = false;
  loadProgress = 0;
  ffmpeg = new FFmpeg();

  running = false;
  execProgress = 0;
  outputUrl: string | undefined = undefined;
  output: string = '';
  log: string = '';

  onLoadCallback: (() => void) | undefined = undefined;

  constructor() {
    makeAutoObservable(this);

    this.ffmpeg.on('log', e => {
      console.log(e);
      runInAction(() => {
        this.output = e.message;
        this.log += `${e.message}\n`;
      });
    });

    this.ffmpeg.on('progress', e => {
      runInAction(() => {
        this.execProgress = e.progress;
      });
    });
  }

  async load() {
    // toBlobURL is used to bypass CORS issue, urls with the same
    // domain can be used directly.
    await this.ffmpeg.load({
      coreURL: await retrieveBlob(
        `${ffmpegBaseURL}/ffmpeg-core.js`,
        'text/javascript',
      ),
      wasmURL: await retrieveBlob(
        `${ffmpegBaseURL}/ffmpeg-core.wasm`,
        'application/wasm',
        progress => {
          runInAction(() => {
            this.loadProgress = progress;
          });
        },
      ),
      workerURL: ffmpegWorker
        ? await retrieveBlob(
            `${ffmpegBaseURL}/${ffmpegWorker}`,
            'text/javascript',
          )
        : undefined,
    });

    runInAction(() => {
      this.loadProgress = 1;
      this.loaded = true;

      if (this.onLoadCallback) {
        this.onLoadCallback();
        this.onLoadCallback = undefined;
      }
    });
  }

  async exec(file: File, args: string[]) {
    this.running = true;
    this.execProgress = 0;
    this.output = '';

    try {
      await this.ffmpeg.writeFile(
        'input',
        new Uint8Array(await file.arrayBuffer()),
      );
      await this.ffmpeg.exec(['-i', 'input', ...args, 'output.mp4']);

      const data = (await this.ffmpeg.readFile('output.mp4')) as Uint8Array;
      return new File([new Uint8Array(data)], 'output.mp4', {
        type: 'video/mp4',
      });
    } finally {
      try {
        await this.ffmpeg.deleteFile('input');
      } catch {
        //
      }
      try {
        await this.ffmpeg.deleteFile('output.mp4');
      } catch {
        //
      }

      runInAction(() => {
        this.running = false;
      });
    }
  }

  cancel() {
    this.ffmpeg.terminate();
    this.load();
  }
}

class MainStore {
  file: File | undefined = undefined;
  fileLoading = false;
  hydrated = true;
  transform: VideoTransform = {};

  ffmpeg = new FfmpegStore();

  step: AppStep = 0;
  video: HTMLVideoElement | undefined = undefined;
  outputUrl: string | undefined = undefined;
  private inputUrl: string | undefined = undefined;
  private pendingStep: 1 | 2 = 1;

  constructor(options: MainStoreOptions = {}) {
    const { autoLoadFfmpeg = true, autoRestore = true } = options;
    makeAutoObservable(this);

    if (autoLoadFfmpeg) {
      void this.ffmpeg.load();
    }

    reaction(
      () => [this.step],
      () => this.video?.pause(),
    );

    reaction(
      () => [
        this.file?.name,
        this.file?.size,
        this.file?.type,
        this.fileLoading,
        this.step,
        JSON.stringify(this.transform),
      ],
      () => {
        void this.persistSession();
      },
    );

    if (autoRestore && isBrowser) {
      const snapshot = this.readPersistedSession();

      if (snapshot) {
        this.hydrated = false;
        void this.restoreSession(snapshot);
      }
    }
  }

  private revokeInputUrl() {
    if (this.inputUrl) {
      URL.revokeObjectURL(this.inputUrl);
      this.inputUrl = undefined;
    }
  }

  private revokeOutputUrl() {
    if (this.outputUrl) {
      URL.revokeObjectURL(this.outputUrl);
      this.outputUrl = undefined;
    }
  }

  private readPersistedSession(): PersistedSession | undefined {
    if (!isBrowser) {
      return undefined;
    }

    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return undefined;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PersistedSession>;
      const step = parsed.step === 2 ? 2 : parsed.step === 1 ? 1 : undefined;
      const transform =
        parsed.transform && typeof parsed.transform === 'object'
          ? parsed.transform
          : {};

      if (parsed.version !== SESSION_VERSION || !step) {
        return undefined;
      }

      return {
        version: SESSION_VERSION,
        step,
        transform,
      };
    } catch {
      return undefined;
    }
  }

  private async persistSession() {
    if (!isBrowser) {
      return;
    }

    if (!this.file) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }

    const step: 1 | 2 = this.step === 2 ? 2 : 1;
    const transform = JSON.parse(
      JSON.stringify(this.transform),
    ) as VideoTransform;

    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        version: SESSION_VERSION,
        step,
        transform,
      } satisfies PersistedSession),
    );
  }

  private async persistFile(file: File) {
    try {
      await set(SESSION_FILE_KEY, file);
    } catch (error) {
      console.error('Unable to persist file', error);
    }
  }

  private async clearPersistedSession() {
    if (!isBrowser) {
      return;
    }

    window.localStorage.removeItem(SESSION_STORAGE_KEY);

    try {
      await del(SESSION_FILE_KEY);
    } catch (error) {
      console.error('Unable to clear persisted file', error);
    }
  }

  async restoreSession(snapshot = this.readPersistedSession()) {
    if (!snapshot) {
      runInAction(() => {
        this.hydrated = true;
      });
      return;
    }

    try {
      const file = await get<File>(SESSION_FILE_KEY);

      if (!file) {
        await this.clearPersistedSession();

        runInAction(() => {
          this.hydrated = true;
        });
        return;
      }

      await this.loadVideo(file, {
        persistFile: false,
        targetStep: snapshot.step,
        transform: snapshot.transform,
      });
    } catch (error) {
      console.error('Unable to restore previous session', error);
      await this.clearPersistedSession();

      runInAction(() => {
        this.hydrated = true;
      });
    }
  }

  reset(transform: VideoTransform = {}) {
    this.transform = { ...transform };
    this.revokeOutputUrl();

    if (this.video) {
      this.video.pause();
      this.video.currentTime = 0.1;
      this.video.muted = !!transform.mute;
    }
  }

  goToEditor() {
    if (!this.video) {
      return;
    }

    this.video.pause();
    this.step = 1;
  }

  goToExport() {
    if (!this.video) {
      return;
    }

    this.video.pause();
    this.step = 2;
  }

  async selectNewFile() {
    this.video?.pause();
    this.video = undefined;
    this.file = undefined;
    this.fileLoading = false;
    this.step = 0;
    this.transform = {};
    this.hydrated = true;
    this.ffmpeg.onLoadCallback = undefined;
    this.revokeInputUrl();
    this.revokeOutputUrl();
    await this.clearPersistedSession();
  }

  setOutputFile(file: File) {
    this.revokeOutputUrl();
    this.outputUrl = URL.createObjectURL(file);
  }

  clearOutput() {
    this.revokeOutputUrl();
  }

  async loadVideo(file: File, options: LoadVideoOptions = {}) {
    const { persistFile = true, targetStep = 1, transform = {} } = options;

    this.video?.pause();
    this.video = undefined;
    this.file = file;
    this.fileLoading = true;
    this.pendingStep = targetStep;
    this.ffmpeg.onLoadCallback = undefined;
    this.reset(transform);
    this.revokeInputUrl();

    if (persistFile) {
      void this.persistFile(file);
    }

    const video = document.createElement('video');
    if (!video.canPlayType(file.type)) {
      const remux = async () => {
        const newFile = await this.ffmpeg.exec(file, [
          '-c:v',
          'copy',
          '-c:a',
          'copy',
        ]);
        if (newFile) {
          void this.loadVideo(newFile, options);
        } else {
          // TODO: Error handling.
          runInAction(() => {
            this.fileLoading = false;
            this.hydrated = true;
          });
        }
      };
      if (this.ffmpeg.loaded) {
        void remux();
      } else {
        this.ffmpeg.onLoadCallback = remux;
      }
      return;
    }

    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    video.autoplay = false;

    // Required when using a Service Worker on iOS Safari.
    video.crossOrigin = 'anonymous';

    video.addEventListener('loadedmetadata', () => {
      runInAction(() => {
        video.currentTime = 0.01;
        video.muted = !!this.transform.mute;
        this.video = video;
      });
    });

    video.addEventListener('canplay', () => {
      if (this.fileLoading) {
        runInAction(() => {
          this.fileLoading = false;
          this.step = this.pendingStep;
          this.hydrated = true;
        });
      }
    });

    video.addEventListener('ended', () => {
      const start = this.transform.time?.[0] || 0;
      video.currentTime = start;
    });

    video.addEventListener('timeupdate', () => {
      const start = this.transform.time?.[0] || 0;
      const end = this.transform.time?.[1] || video.duration;

      if (video.currentTime > end) {
        video.currentTime = start;
      } else if (video.currentTime < start - 1) {
        video.currentTime = start;
      }
    });

    this.inputUrl = URL.createObjectURL(file);
    video.src = this.inputUrl;
  }
}

export { SESSION_STORAGE_KEY, SESSION_FILE_KEY, MainStore };

export const mainStore = new MainStore({
  autoLoadFfmpeg: !isTestEnvironment,
  autoRestore: !isTestEnvironment,
});
