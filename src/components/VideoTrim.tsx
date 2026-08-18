import React, { useEffect, useRef, useState } from 'react';
import { usePointerDrag } from 'react-use-pointer-drag';
import clsx from 'clsx';

import styles from './VideoTrim.module.scss';
import { clamp, humanTime } from '../helpers';
import { Time } from '../types';

interface VideoTrimProps {
  labels: {
    duration: string;
    help: string;
    trim: string;
  };
  onChange: (time: Time) => void;
  time?: Time;
  toolbarControls?: React.ReactNode;
  video: HTMLVideoElement;
}

const MIN_DURATION = 1;
const MIN_VISIBLE_DURATION = MIN_DURATION * 2;
const DURATION_SNAP_FACTOR = 0.02;
const MAX_ZOOM = 20;
const TICK_STEPS = [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

function getVisibleDuration(duration: number, zoom: number) {
  return clamp(
    duration / zoom,
    Math.min(MIN_VISIBLE_DURATION, duration),
    duration,
  );
}

function getTickStep(visibleDuration: number) {
  return (
    TICK_STEPS.find(step => visibleDuration / step <= 6) ??
    TICK_STEPS[TICK_STEPS.length - 1]
  );
}

function formatRulerTime(time: number, step: number) {
  if (step < 1) {
    return humanTime(time);
  }

  const totalSeconds = Math.max(0, Math.floor(time));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatZoom(zoom: number) {
  return `${zoom.toFixed(1)}x`;
}

export const VideoTrim: React.FC<VideoTrimProps> = ({
  labels,
  onChange,
  toolbarControls,
  video,
  time = [0, video.duration],
}) => {
  const [currentTime, setCurrentTime] = useState(video.currentTime);
  const [zoom, setZoom] = useState(1);
  const [visibleStart, setVisibleStart] = useState(0);
  const ignoreTimeUpdatesRef = useRef(false);
  const videoRef = useRef(video);

  const timelineRef = useRef<HTMLDivElement>(null);
  const visibleDuration = getVisibleDuration(video.duration, zoom);
  const visibleDurationRef = useRef(visibleDuration);
  const visibleEnd = visibleStart + visibleDuration;
  const maxVisibleStart = Math.max(video.duration - visibleDuration, 0);
  const tickStep = getTickStep(visibleDuration);
  const ticks: number[] = [];
  const firstTick = Math.ceil(visibleStart / tickStep) * tickStep;

  useEffect(() => {
    videoRef.current = video;
  }, [video]);

  for (
    let tick = firstTick;
    tick <= visibleEnd + tickStep * 0.5;
    tick = Number((tick + tickStep).toFixed(4))
  ) {
    ticks.push(tick);
  }

  const focusTimeline = (targetTime: number, nextZoom = zoom) => {
    const nextVisibleDuration = getVisibleDuration(video.duration, nextZoom);
    setVisibleStart(
      clamp(
        targetTime - nextVisibleDuration / 2,
        0,
        Math.max(video.duration - nextVisibleDuration, 0),
      ),
    );
  };

  const revealTime = (targetTime: number) => {
    const duration = visibleDurationRef.current;
    const padding = Math.min(duration * 0.15, 1);
    const maxStart = Math.max(video.duration - duration, 0);

    setVisibleStart(start => {
      if (targetTime < start + padding) {
        return clamp(targetTime - padding, 0, maxStart);
      }

      if (targetTime > start + duration - padding) {
        return clamp(targetTime - duration + padding, 0, maxStart);
      }

      return start;
    });
  };

  const getTimeFromPointer = (x: number, rect: DOMRect) =>
    clamp(
      visibleStart + ((x - rect.left) / rect.width) * visibleDuration,
      0,
      video.duration,
    );

  const getTimePosition = (value: number) =>
    ((clamp(value, visibleStart, visibleEnd) - visibleStart) /
      visibleDuration) *
    100;

  const { dragProps, dragState } = usePointerDrag<{
    direction: string;
    time?: Time;
    currentTime?: number;
    paused: boolean;
    visibleStart?: number;
  }>({
    stopPropagation: true,
    pointerDownStopPropagation: true,
    onStart: () => {
      video.pause();
    },
    onClick: ({ state, x }) => {
      if (state.direction === 'move') {
        return;
      }

      const rect = timelineRef.current!.getBoundingClientRect();
      const nextCurrentTime = clamp(
        getTimeFromPointer(x, rect),
        time[0],
        time[1],
      );
      setCurrentTime(nextCurrentTime);
      videoRef.current.currentTime = nextCurrentTime;
      revealTime(nextCurrentTime);
    },
    onMove: ({ x, deltaX, state }) => {
      ignoreTimeUpdatesRef.current = true;
      const rect = timelineRef.current!.getBoundingClientRect();
      const pointerTime = getTimeFromPointer(x, rect);
      const newTime: Time = [...(state.time || time)];
      let shouldUpdateRange = false;

      switch (state.direction) {
        case 'pan': {
          const nextVisibleStart = clamp(
            (state.visibleStart ?? visibleStart) -
              (deltaX / rect.width) * visibleDuration,
            0,
            maxVisibleStart,
          );
          setVisibleStart(nextVisibleStart);
          break;
        }
        case 'move': {
          const deltaTime = clamp(
            (deltaX / rect.width) * visibleDuration,
            -1 * state.time![0],
            video.duration - state.time![1],
          );

          newTime[0] = state.time![0] + deltaTime;
          newTime[1] = state.time![1] + deltaTime;
          shouldUpdateRange = true;

          const nextCurrentTime = clamp(
            video.currentTime,
            newTime[0],
            newTime[1],
          );
          setCurrentTime(nextCurrentTime);
          videoRef.current.currentTime = nextCurrentTime;
          revealTime(deltaTime >= 0 ? newTime[1] : newTime[0]);
          break;
        }
        case 'left':
          newTime[0] = Math.min(
            pointerTime,
            Math.max(newTime[1] - MIN_DURATION, 0),
          );
          shouldUpdateRange = true;

          if (
            Math.abs(newTime[0] - currentTime) <=
            Math.max(visibleDuration * DURATION_SNAP_FACTOR, 0.05)
          ) {
            newTime[0] = currentTime;
          }

          videoRef.current.currentTime = Math.min(newTime[0] + 0.01, newTime[1]);
          revealTime(newTime[0]);
          break;
        case 'right':
          newTime[1] = Math.max(
            pointerTime,
            Math.min(newTime[0] + MIN_DURATION, video.duration),
          );
          shouldUpdateRange = true;

          if (
            Math.abs(newTime[1] - currentTime) <=
            Math.max(visibleDuration * DURATION_SNAP_FACTOR, 0.05)
          ) {
            newTime[1] = currentTime;
          }

          videoRef.current.currentTime = newTime[1];
          revealTime(newTime[1]);
          break;
        case 'seek': {
          const nextCurrentTime = clamp(
            pointerTime,
            state.time![0],
            state.time![1],
          );
          setCurrentTime(nextCurrentTime);
          videoRef.current.currentTime = nextCurrentTime;
          revealTime(nextCurrentTime);
          break;
        }
      }

      if (shouldUpdateRange) {
        onChange(newTime);
      }
    },
    onEnd: ({ state }) => {
      ignoreTimeUpdatesRef.current = false;

      if (typeof state.currentTime !== 'undefined') {
        videoRef.current.currentTime = state.currentTime;
      }

      if (!state.paused) {
        video.play();
      }
    },
  });

  useEffect(() => {
    visibleDurationRef.current = visibleDuration;
  }, [visibleDuration]);

  useEffect(() => {
    queueMicrotask(() => {
      setCurrentTime(video.currentTime);
      setZoom(1);
      setVisibleStart(0);
    });
  }, [video]);

  useEffect(() => {
    queueMicrotask(() => {
      setVisibleStart(start => clamp(start, 0, maxVisibleStart));
    });
  }, [maxVisibleStart]);

  useEffect(() => {
    const update = () => {
      if (!ignoreTimeUpdatesRef.current) {
        setCurrentTime(video.currentTime);
      }
    };

    video.addEventListener('pause', update);
    video.addEventListener('playing', update);
    video.addEventListener('play', update);
    video.addEventListener('timeupdate', update);

    return () => {
      video.removeEventListener('pause', update);
      video.removeEventListener('playing', update);
      video.removeEventListener('play', update);
      video.removeEventListener('timeupdate', update);
    };
  }, [video]);

  const resetZoom = () => {
    setZoom(1);
    setVisibleStart(0);
  };

  const handleTimelineWheel: React.WheelEventHandler<
    HTMLDivElement
  > = event => {
    if (!timelineRef.current || video.duration <= MIN_VISIBLE_DURATION) {
      return;
    }

    event.preventDefault();
    const rect = timelineRef.current.getBoundingClientRect();
    const focusTime = clamp(
      visibleStart +
        ((event.clientX - rect.left) / rect.width) * visibleDuration,
      0,
      video.duration,
    );
    const nextZoom = clamp(
      event.deltaY < 0 ? zoom * 1.15 : zoom / 1.15,
      1,
      MAX_ZOOM,
    );
    setZoom(nextZoom);
    focusTimeline(focusTime, nextZoom);
  };

  return (
    <div className={styles.trim}>
      <div className={styles.toolbar}>
        <div className={styles.summary}>
          <span>{humanTime(time[0])}</span>
          <span>{humanTime(time[1])}</span>
          <span>
            {labels.duration} {humanTime(time[1] - time[0])}
          </span>
        </div>
        <div
          className={styles.toolbarActions}
          data-testid="trim-toolbar-actions"
        >
          <button
            className={styles.resetButton}
            disabled={zoom === 1}
            onClick={resetZoom}
            type="button"
          >
            {formatZoom(zoom)}
          </button>
          {toolbarControls && (
            <div className={styles.toolbarControls}>{toolbarControls}</div>
          )}
        </div>
      </div>

      <div className={styles.helpText}>{labels.help}</div>

      <div
        className={styles.timeline}
        onDoubleClick={resetZoom}
        onWheel={handleTimelineWheel}
      >
        <div className={styles.canvas} ref={timelineRef}>
          <div
            className={styles.ruler}
            {...dragProps({
              direction: 'pan',
              visibleStart,
              paused: video.paused,
              time,
            })}
          >
            {ticks.map(tick => (
              <div
                className={styles.tick}
                key={tick}
                style={{ left: `${getTimePosition(tick)}%` }}
              >
                <span>{formatRulerTime(tick, tickStep)}</span>
              </div>
            ))}
          </div>

          <div
            className={styles.track}
            {...dragProps({
              direction: 'pan',
              visibleStart,
              paused: video.paused,
              time,
            })}
          >
            <div
              className={styles.range}
              style={{
                left: `${getTimePosition(time[0])}%`,
                right: `${100 - getTimePosition(time[1])}%`,
              }}
              {...dragProps({
                direction: 'move',
                time,
                paused: video.paused,
              })}
            >
              <div className={styles.rangeInner}>
                <div className={styles.rangeTitle}>{labels.trim}</div>
                <div className={styles.rangeDuration}>
                  {humanTime(time[1] - time[0])}
                </div>
              </div>
              <div
                className={clsx(styles.handleLeft, {
                  [styles.active]: dragState?.direction === 'left',
                })}
                data-time={humanTime(time[0])}
                {...dragProps({
                  direction: 'left',
                  currentTime,
                  paused: video.paused,
                  time,
                })}
              />
              <div
                className={clsx(styles.handleRight, {
                  [styles.active]: dragState?.direction === 'right',
                })}
                data-time={humanTime(time[1])}
                {...dragProps({
                  direction: 'right',
                  currentTime,
                  paused: video.paused,
                  time,
                })}
              />
            </div>
          </div>

          <div
            className={styles.playhead}
            style={{
              left: `${getTimePosition(currentTime)}%`,
            }}
            {...dragProps({
              direction: 'seek',
              time,
              paused: video.paused,
            })}
          >
            <div
              className={clsx(styles.playheadLabel, {
                [styles.active]: dragState?.direction === 'seek',
              })}
            >
              {humanTime(currentTime)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
