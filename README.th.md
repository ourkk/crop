# crop

Crop และ trim วิดีโอผ่านเว็บเบราว์เซอร์ สร้างด้วย React และ [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm)

[ทดลองใช้งาน](https://ourkk.github.io/crop/)

- ✔️ Crop และ trim ได้ในเบราว์เซอร์
- ✔️ ไม่มีลายน้ำ
- ✔️ ไฟล์วิดีโอของคุณจะอยู่บนคอมพิวเตอร์ของคุณเท่านั้น

## การติดตั้ง

ติดตั้งโปรเจกต์ด้วย `bun install` หรือ `bun install`

รัน development server ด้วย:

```bash
bun run dev
```

สร้าง production build ด้วย:

```bash
bun run build:dist
```

ถ้าใช้ Bun ให้ใช้ `bun run dev` และ `bun run build:dist`

## การตั้งค่า Environment Variables

สร้างไฟล์ `.env` จากไฟล์ `.env.example`:

```bash
cp .env.example .env
```

แก้ไขค่าต่อไปนี้ในไฟล์ `.env`:

```env
VITE_ENABLE_MT=0
```

ตั้งค่า `VITE_ENABLE_MT=1` เมื่อต้องการเปิดใช้ multi-core ffmpeg.wasm และ environment รองรับ `SharedArrayBuffer`

## Multi-core ffmpeg.wasm

เพื่อเปิดใช้งาน multi-core ffmpeg.wasm จำเป็นต้องมี SharedArrayBuffer และตั้งค่า env variable `VITE_ENABLE_MT` เป็น `1`

ฟีเจอร์นี้ยังอยู่ระหว่างพัฒนาและอาจไม่ทำงานตามที่คาดหวัง

### Nginx:

```nginx
server {
  # ...
  add_header Cross-Origin-Embedder-Policy 'require-corp';
	add_header Cross-Origin-Opener-Policy 'same-origin';
  # ...
}
```

ดูเพิ่มเติม: https://developer.chrome.com/blog/enabling-shared-array-buffer/
