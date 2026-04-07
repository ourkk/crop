import { Area } from '../types';

export interface PreviewSize {
  width: number;
  height: number;
}

export interface CropBoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getFittedPreviewSize(
  containerWidth: number,
  containerHeight: number,
  videoWidth: number,
  videoHeight: number,
): PreviewSize {
  if (
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    videoWidth <= 0 ||
    videoHeight <= 0
  ) {
    return { width: 0, height: 0 };
  }

  const scale = Math.min(
    containerWidth / videoWidth,
    containerHeight / videoHeight,
    1,
  );

  return {
    width: videoWidth * scale,
    height: videoHeight * scale,
  };
}

export function getCropBoxRect(
  area: Area,
  videoWidth: number,
  videoHeight: number,
  previewSize: PreviewSize,
): CropBoxRect {
  if (
    previewSize.width <= 0 ||
    previewSize.height <= 0 ||
    videoWidth <= 0 ||
    videoHeight <= 0
  ) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }

  const scaleX = previewSize.width / videoWidth;
  const scaleY = previewSize.height / videoHeight;

  return {
    left: area[0] * scaleX,
    top: area[1] * scaleY,
    width: area[2] * scaleX,
    height: area[3] * scaleY,
  };
}
