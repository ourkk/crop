# crop

Crop and trim video directly in the browser. Built with React and [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm)

[Live demo](https://ourkk.github.io/crop/)

- ✔️ Crop and trim timeline in-browser
- ✔️ No watermarks
- ✔️ Your video files stay on your computer

## Building

Install the project with `bun install` or `bun install`.

Run the development server with:

```bash
bun run dev
```

Create a production build with:

```bash
bun run build:dist
```

If you prefer Bun, use `bun run dev` and `bun run build:dist`.

## Environment Variables

Create `.env` from `.env.example` when you want to override defaults:

```bash
cp .env.example .env
```

`VITE_ENABLE_MT=1` enables multi-core ffmpeg.wasm when `SharedArrayBuffer` is available.

## Multi-core ffmpeg.wasm

To enable multi-core ffmpeg.wasm, SharedArrayBuffer needs to be available and env variable `VITE_ENABLE_MT` needs to equal `1`.

This is a work-in-progress feature and it may not work as expected.

### Nginx:

```nginx
server {
  # ...
  add_header Cross-Origin-Embedder-Policy 'require-corp';
	add_header Cross-Origin-Opener-Policy 'same-origin';
  # ...
}

```

See: https://developer.chrome.com/blog/enabling-shared-array-buffer/
