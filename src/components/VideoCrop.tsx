import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePointerDrag } from 'react-use-pointer-drag';

import styles from './VideoCrop.module.scss';
import { clamp } from '../helpers';
import { Area, Ratio, VideoTransform } from '../types';
import { getCropBoxRect, getFittedPreviewSize } from './videoCropLayout';

const MIN_CROP_SIZE = 100;

interface VideoCropProps {
  onChange: (area: Area) => void;
  ratioName: string;
  transform: VideoTransform;
  video: HTMLVideoElement;
}

function ensureRatio(ratio: Ratio, area: Area): Area {
  const newArea: Area = [...area];

  if (ratio > 1) {
    newArea[3] = newArea[2] / ratio;
  } else {
    newArea[2] = newArea[3] * ratio;
  }

  return newArea;
}

const handleDirections = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export const VideoCrop: React.FC<VideoCropProps> = ({
  transform,
  onChange,
  ratioName,
  video,
}) => {
  const { area = [0, 0, video.videoWidth, video.videoHeight] } = transform;
  const ratio: Ratio | undefined =
    ratioName === 'free'
      ? undefined
      : Number(ratioName.split(':')[0]) / Number(ratioName.split(':')[1]);
  const cropRef = useRef<HTMLDivElement>(null);
  const canvasPreviewRef = useRef<HTMLCanvasElement>(null);
  const transformRef = useRef(transform);
  const onChangeRef = useRef(onChange);
  const [previewSize, setPreviewSize] = useState(() =>
    getFittedPreviewSize(0, 0, video.videoWidth, video.videoHeight),
  );

  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useLayoutEffect(() => {
    const element = cropRef.current;

    if (!element) {
      return;
    }

    const updatePreviewSize = (
      width = element.clientWidth,
      height = element.clientHeight,
    ) => {
      setPreviewSize(currentSize => {
        const nextSize = getFittedPreviewSize(
          width,
          height,
          video.videoWidth,
          video.videoHeight,
        );

        if (
          currentSize.width === nextSize.width &&
          currentSize.height === nextSize.height
        ) {
          return currentSize;
        }

        return nextSize;
      });
    };

    updatePreviewSize();

    if (typeof ResizeObserver === 'undefined') {
      const handleWindowResize = () => {
        updatePreviewSize();
      };

      window.addEventListener('resize', handleWindowResize);

      return () => {
        window.removeEventListener('resize', handleWindowResize);
      };
    }

    const observer = new ResizeObserver(entries => {
      const entry = entries[0];

      if (entry) {
        updatePreviewSize(entry.contentRect.width, entry.contentRect.height);
      } else {
        updatePreviewSize();
      }
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [video.videoHeight, video.videoWidth]);

  useEffect(() => {
    if (ratio === undefined) {
      return;
    }

    const currentArea = transformRef.current.area ?? [0, 0, video.videoWidth, video.videoHeight];
    onChangeRef.current(ensureRatio(ratio, currentArea));
  }, [ratio, video.videoHeight, video.videoWidth]);

  const { dragProps } = usePointerDrag<{
    dirX: number;
    dirY: number;
    area: Area;
  }>({
    preventDefault: true,
    stopPropagation: true,
    onMove: ({ x, y, deltaX, deltaY, state: { dirX, dirY, area } }) => {
      const rect = canvasPreviewRef.current!.getBoundingClientRect();

      const newArea: Area = [...area];

      if (dirX === 0 && dirY === 0) {
        newArea[0] = clamp(
          area[0] + deltaX / (rect.width / video.videoWidth),
          0,
          video.videoWidth - area[2],
        );
        newArea[1] = clamp(
          area[1] + deltaY / (rect.height / video.videoHeight),
          0,
          video.videoHeight - area[3],
        );
      } else {
        const relativeX = clamp(
          (x - rect.left) / (rect.width / video.videoWidth),
          0,
          video.videoWidth,
        );
        const relativeY = clamp(
          (y - rect.top) / (rect.height / video.videoHeight),
          0,
          video.videoHeight,
        );

        const endX = area[0] + area[2];
        const endY = area[1] + area[3];

        if (ratio) {
          const dX = dirX === -1 ? area[0] - relativeX : relativeX - endX;
          const dY = dirY === -1 ? area[1] - relativeY : relativeY - endY;

          const cX = endX - area[2] / 2;
          const cY = endY - area[3] / 2;

          const newMaxWidth = area[2] + dX;
          const newMaxHeight = area[3] + dY;

          let newWidth = MIN_CROP_SIZE;

          if (dirX === 0) {
            newWidth = Math.min(
              cX * 2,
              (video.videoWidth - cX) * 2,
              newMaxHeight * ratio,
            );
          } else if (dirY === 0) {
            newWidth = Math.min(
              cY * 2 * ratio,
              (video.videoHeight - cY) * 2 * ratio,
              newMaxWidth,
            );
          } else {
            const maxWidth = dirX === -1 ? endX : video.videoWidth - area[0];
            const maxHeight = dirY === -1 ? endY : video.videoHeight - area[1];

            newWidth = Math.max(
              Math.min(maxWidth, newMaxHeight * ratio),
              Math.min(newMaxWidth, maxHeight * ratio),
            );
          }

          newWidth = Math.max(
            MIN_CROP_SIZE / (dirY === 0 ? 1 : ratio),
            newWidth,
          );
          const newHeight = newWidth / ratio;

          newArea[0] -= (area[2] - newWidth) * (0.5 * dirX - 0.5);
          newArea[1] -= (area[3] - newHeight) * (0.5 * dirY - 0.5);
          newArea[2] = newWidth;
          newArea[3] = newHeight;
        } else {
          if (dirY === -1) {
            newArea[1] = Math.min(relativeY, Math.max(endY - MIN_CROP_SIZE, 0));
            newArea[3] = endY - newArea[1];
          } else if (dirY === 1) {
            newArea[3] = Math.max(
              relativeY - newArea[1],
              Math.min(MIN_CROP_SIZE, video.videoHeight),
            );
          }

          if (dirX === -1) {
            newArea[0] = Math.min(relativeX, Math.max(endX - MIN_CROP_SIZE, 0));
            newArea[2] = endX - newArea[0];
          } else if (dirX === 1) {
            newArea[2] = Math.max(
              relativeX - newArea[0],
              Math.min(MIN_CROP_SIZE, video.videoWidth),
            );
          }
        }
      }

      onChange(newArea);
    },
  });

  useEffect(() => {
    let updating = true;

    const canvas = canvasPreviewRef.current;
    const context = canvas?.getContext('2d');

    const CANVAS_FRAME_TIME = 1000 / 30;
    let time = Date.now();

    const update = () => {
      if (!updating) {
        return;
      }

      const now = Date.now();
      const shouldDraw =
        now - time > CANVAS_FRAME_TIME && video.readyState === 4;

      if (canvas && context && shouldDraw) {
        time = now;
        context.reset();
        const transform = transformRef.current;
        context.clearRect(0, 0, canvas.width, canvas.height);

        if (transform.flipH) {
          context.translate(canvas.width, 0);
          context.scale(-1, 1);
        }

        if (transform.flipV) {
          context.translate(0, canvas.height);
          context.scale(1, -1);
        }

        const area = transform.area!;

        if (!area) {
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
        } else {
          context.filter = 'brightness(0.25)';
          context.drawImage(video, 0, 0, canvas.width, canvas.height);

          const x =
            (transform.flipH ? video.videoWidth - area[2] - area[0] : area[0]) *
            (video.videoWidth / canvas.width);
          const y =
            (transform.flipV
              ? video.videoHeight - area[3] - area[1]
              : area[1]) *
            (video.videoHeight / canvas.height);
          const w = area[2] * (video.videoWidth / canvas.width);
          const h = area[3] * (video.videoHeight / canvas.height);

          context.filter = 'none';
          context.drawImage(video, x, y, w, h, x, y, w, h);
        }
      }

      requestAnimationFrame(update);
    };

    requestAnimationFrame(update);

    return () => {
      updating = false;
    };
  }, [video]);

  const cropWidth = Math.trunc(area[2] / 2) * 2;
  const cropHeight = Math.trunc(area[3] / 2) * 2;
  const cropBox = getCropBoxRect(
    area,
    video.videoWidth,
    video.videoHeight,
    previewSize,
  );

  return (
    <div className={styles.editor}>
      <div className={styles.crop} ref={cropRef}>
        <div
          className={styles.viewport}
          data-testid="crop-viewport"
          style={{
            width: `${previewSize.width}px`,
            height: `${previewSize.height}px`,
          }}
        >
          <canvas
            width={video.videoWidth}
            height={video.videoHeight}
            className={styles.videoPreview}
            data-testid="preview-canvas"
            ref={canvasPreviewRef}
            style={{
              width: `${previewSize.width}px`,
              height: `${previewSize.height}px`,
            }}
          />
          <div
            className={styles.box}
            data-testid="crop-box"
            style={{
              left: `${cropBox.left}px`,
              top: `${cropBox.top}px`,
              width: `${cropBox.width}px`,
              height: `${cropBox.height}px`,
            }}
          >
            <div className={styles.dimensions}>
              {cropWidth}px x {cropHeight}px
            </div>
            <svg
              viewBox="0 0 90 90"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="none"
              {...dragProps({ dirX: 0, dirY: 0, area })}
            >
              <line
                x1="30"
                y1="0"
                x2="30"
                y2="90"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="60"
                y1="0"
                x2="60"
                y2="90"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="0"
                y1="30"
                x2="90"
                y2="30"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="0"
                y1="60"
                x2="90"
                y2="60"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div className={styles.handles}>
              {handleDirections.map(direction => (
                <div
                  key={direction}
                  className={styles[`handle-${direction}`]}
                  style={{ cursor: `${direction}-resize` }}
                  {...dragProps({
                    dirX: direction.includes('e')
                      ? 1
                      : direction.includes('w')
                        ? -1
                        : 0,
                    dirY: direction.includes('s')
                      ? 1
                      : direction.includes('n')
                        ? -1
                        : 0,
                    area,
                  })}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
