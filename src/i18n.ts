export type AppLanguage = 'en' | 'th';

type Primitive = number | string;
export type TranslationParams = Record<string, Primitive>;

const en = {
  appLanguage: 'Language',
  duration: 'Length',
  editor: 'Editor',
  editorHint: 'Review the crop, then submit when ready',
  exportGif: 'Export GIF',
  exportMp4: 'Export MP4',
  gifOptimizedHint: 'GIF uses 12 fps, a 720px max edge, and an optimized palette.',
  hideLog: 'Hide log',
  howTo: 'How to use it',
  importVideo: 'Import Video',
  installFfmpeg: 'Install FFmpeg if needed:',
  languageEnglish: 'English',
  languageThai: 'Thai',
  largeFileDescription:
    'Your file is {{size}} GB, which is larger than the 2 GB in-browser limit.',
  largeFileTerminalHint: 'Copy and run this command in your terminal:',
  largeFileTerminalTitle: 'Workaround: run FFmpeg in your terminal',
  largeFileTitle: 'File too large',
  largeFileWasm:
    'Chrome cannot process files this large in memory because of WebAssembly limits.',
  loading: 'Loading...',
  loadingFfmpeg: 'Loading FFmpeg. This can take a moment.',
  noVideoSelected: 'No video selected',
  openTerminal:
    'Open Terminal (macOS/Linux) or Command Prompt / PowerShell (Windows)',
  pasteCommand: 'Paste the command and press Enter',
  preparingPreviewLoad: 'Preparing video preview: loading FFmpeg',
  preparingPreviewProcess: 'Preparing video preview: processing media',
  processing: 'Processing',
  processingGif: 'Processing optimized GIF',
  ratio: 'Ratio',
  ratioFree: 'Free',
  reEncodeVideo:
    'Re-encode video with libx264. Turn this off to copy codecs faster with a larger file.',
  reset: 'Reset',
  resolution: 'Resolution',
  restoringLatestWork: 'Restoring your last session...',
  scale: 'Scale',
  selectVideoFile: 'Choose Video File',
  selectedFileNotes:
    'Common video formats are supported, including MP4, MOV, MKV, AVI, and WebM.',
  selectedFilePrivacy:
    'Trim, crop, and export all run in your browser. Nothing is uploaded.',
  showLog: 'Show log',
  size: 'Size',
  submit: 'Submit',
  terminalGoToFolder: 'Go to the folder that contains the video file',
  trim: 'Trim',
  trimHelp: 'Scroll to zoom, then drag empty space to pan the timeline',
  back: 'Back',
  backToEdit: 'Back to edit',
  cancel: 'Cancel',
  copyCommand: 'Copy command',
  copiedCommand: 'Copied',
  download: 'Download',
  flipH: 'Flip H',
  flipV: 'Flip V',
  mute: 'Mute',
  unmute: 'Unmute',
  play: 'Play',
  pause: 'Pause',
  waitForCompletion:
    'Wait for processing to finish. The output file will be created next to your source video.',
} as const;

const th: Record<keyof typeof en, string> = {
  appLanguage: 'ภาษา',
  duration: 'ยาว',
  editor: 'ตัวแก้ไข',
  editorHint: 'ตรวจครอปให้เรียบร้อยแล้วกดยืนยัน',
  exportGif: 'ส่งออก GIF',
  exportMp4: 'ส่งออก MP4',
  gifOptimizedHint: 'GIF ใช้ 12 fps, จำกัดด้านยาวสูงสุด 720px และใช้ palette แบบ optimize',
  hideLog: 'ซ่อน log',
  howTo: 'วิธีการ',
  importVideo: 'นำเข้าวิดีโอ',
  installFfmpeg: 'ติดตั้ง FFmpeg หากจำเป็น:',
  languageEnglish: 'อังกฤษ',
  languageThai: 'ไทย',
  largeFileDescription:
    'ไฟล์ของคุณมีขนาด {{size}} GB ซึ่งเกินขีดจำกัด 2 GB สำหรับการประมวลผลในเบราว์เซอร์',
  largeFileTerminalHint: 'คัดลอกแล้วรันคำสั่งนี้ใน terminal ของคุณ:',
  largeFileTerminalTitle: 'วิธีแก้ไข: ใช้ FFmpeg ผ่าน Terminal',
  largeFileTitle: 'ไฟล์ใหญ่เกินไป',
  largeFileWasm:
    'Chrome ไม่สามารถประมวลผลไฟล์ขนาดนี้ในหน่วยความจำได้ เพราะข้อจำกัดของ WebAssembly',
  loading: 'กำลังโหลด...',
  loadingFfmpeg: 'กำลังโหลด FFmpeg... กรุณารอสักครู่',
  noVideoSelected: 'ไม่ได้เลือกวิดีโอ',
  openTerminal:
    'เปิด Terminal (macOS/Linux) หรือ Command Prompt / PowerShell (Windows)',
  pasteCommand: 'วางคำสั่งแล้วกด Enter',
  preparingPreviewLoad: 'กำลังเตรียมพรีวิววิดีโอ: โหลด FFmpeg',
  preparingPreviewProcess: 'กำลังเตรียมพรีวิววิดีโอ: ประมวลผลไฟล์',
  processing: 'กำลังประมวลผล',
  processingGif: 'กำลังประมวลผล GIF แบบ optimize',
  ratio: 'อัตราส่วน',
  ratioFree: 'อิสระ',
  reEncodeVideo:
    'เข้ารหัสวิดีโอใหม่ด้วย libx264 ปิดตัวเลือกนี้เพื่อคัดลอก codec ได้เร็วขึ้นแต่ไฟล์จะใหญ่กว่า',
  reset: 'รีเซ็ต',
  resolution: 'ความละเอียด',
  restoringLatestWork: 'กำลังกู้คืนงานล่าสุด...',
  scale: 'ขนาด',
  selectVideoFile: 'เลือกไฟล์วิดีโอ',
  selectedFileNotes: 'รองรับไฟล์วิดีโอทั่วไป เช่น MP4, MOV, MKV, AVI และ WebM',
  selectedFilePrivacy:
    'การ trim, crop และส่งออกทำงานในเบราว์เซอร์ ไฟล์ไม่ถูกอัปโหลดออกจากเครื่อง',
  showLog: 'แสดง log',
  size: 'ขนาด',
  submit: 'ยืนยัน',
  terminalGoToFolder: 'ไปที่โฟลเดอร์ที่มีไฟล์วิดีโอ',
  trim: 'ตัดช่วง',
  trimHelp: 'Scroll เพื่อ zoom แล้ว drag พื้นที่ว่างเพื่อเลื่อน timeline',
  back: 'กลับ',
  backToEdit: 'กลับไปแก้ไข',
  cancel: 'ยกเลิก',
  copyCommand: 'คัดลอกคำสั่ง',
  copiedCommand: 'คัดลอกแล้ว',
  download: 'ดาวน์โหลด',
  flipH: 'พลิกแนวนอน',
  flipV: 'พลิกแนวตั้ง',
  mute: 'ปิดเสียง',
  unmute: 'เปิดเสียง',
  play: 'เล่น',
  pause: 'หยุด',
  waitForCompletion:
    'รอให้การประมวลผลเสร็จ ไฟล์ผลลัพธ์จะถูกสร้างไว้ข้างไฟล์วิดีโอต้นฉบับ',
};

const translations = { en, th } as const;

export type TranslationKey = keyof typeof en;

export function translate(
  language: AppLanguage,
  key: TranslationKey,
  params?: TranslationParams,
) {
  const template = translations[language][key];

  if (!params) {
    return template;
  }

  return Object.entries(params).reduce(
    (result, [name, value]) =>
      result.split(`{{${name}}}`).join(String(value)),
    template,
  );
}
