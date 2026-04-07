import React, { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import {
  BsCheck,
  BsPause,
  BsPlay,
  BsVolumeMute,
  BsSymmetryVertical,
  BsSymmetryHorizontal,
  BsVolumeUp,
  BsArrowCounterclockwise,
} from 'react-icons/bs';

import styles from './Crop.module.scss';
import { mainStore } from '../stores/main';
import { VideoCrop } from '../components/VideoCrop';
import { VideoTrim } from '../components/VideoTrim';

function shouldIgnorePlaybackShortcut(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      !!target.closest(
        'input, textarea, select, button, [contenteditable="true"]',
      ))
  );
}

export const Crop: React.FC = observer(() => {
  const video = mainStore.video;
  const [playing, setPlaying] = useState(!video?.paused);
  const [ratioName, setRatioName] = useState('free');

  const togglePlayback = () => {
    if (!video) {
      return;
    }

    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  };

  useEffect(() => {
    if (!video) {
      return;
    }

    const update = () => {
      setPlaying(!video.paused);
    };

    update();
    video.addEventListener('pause', update);
    video.addEventListener('play', update);
    video.addEventListener('playing', update);

    return () => {
      video.removeEventListener('pause', update);
      video.removeEventListener('play', update);
      video.removeEventListener('playing', update);
    };
  }, [video]);

  useEffect(() => {
    if (!video) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.code !== 'Space' ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        shouldIgnorePlaybackShortcut(event.target)
      ) {
        return;
      }

      event.preventDefault();
      togglePlayback();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [video]);

  if (!video) {
    return (
      <div>
        <span>ไม่ได้เลือกวิดีโอ</span>
      </div>
    );
  }

  return (
    <div className={styles.step}>
      <div className={styles.shell}>
        <div className={styles.topbar}>
          <div className={styles.heading}>
            <span className={styles.windowLabel}>Editor</span>
            <span className={styles.windowHint}>ถ้าเสร็จแล้วให้กด Submit</span>
          </div>
          <div className={styles.controls}>
            <div className={styles.group}>
              <button
                className={styles.toolButton}
                onClick={() => {
                  void mainStore.selectNewFile();
                }}
                title="กลับไปเลือกไฟล์ใหม่"
                type="button"
              >
                <span>Back</span>
              </button>
              <button
                className={styles.toolButton}
                onClick={() => {
                  mainStore.reset();
                }}
                title="รีเซ็ต"
                type="button"
              >
                <BsArrowCounterclockwise />
                <span>Reset</span>
              </button>
              <button
                className={styles.submitButton}
                onClick={() => {
                  mainStore.goToExport();
                }}
                title="Submit"
                type="button"
              >
                <BsCheck />
                <span>Submit</span>
              </button>
            </div>
          </div>
        </div>

        <div className={styles.timelinePanel}>
          <VideoTrim
            time={mainStore.transform.time}
            toolbarControls={
              <div className={styles.timelineTools}>
                <button
                  className={styles.toolButton}
                  onClick={togglePlayback}
                  title={playing ? 'หยุดชั่วคราว' : 'เล่น'}
                  type="button"
                >
                  {playing ? <BsPause /> : <BsPlay />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>
                <label className={styles.selectControl}>
                  <span>Ratio</span>
                  <select
                    className={styles.ratioSelect}
                    data-testid="ratio-select"
                    value={ratioName}
                    onChange={event => {
                      setRatioName(event.target.value);
                    }}
                  >
                    <option value="free">Free</option>
                    <option value="1:1">1:1</option>
                    <option value="2:3">2:3</option>
                    <option value="3:2">3:2</option>
                    <option value="3:4">3:4</option>
                    <option value="4:3">4:3</option>
                    <option value="9:16">9:16</option>
                    <option value="16:9">16:9</option>
                  </select>
                </label>
                <button
                  className={styles.toolButton}
                  title={mainStore.transform.mute ? 'เปิดเสียง' : 'ปิดเสียง'}
                  onClick={() => {
                    runInAction(() => {
                      const mute = !mainStore.transform.mute;
                      mainStore.transform = {
                        ...mainStore.transform,
                        mute,
                      };
                      video.muted = mute;
                    });
                  }}
                  type="button"
                >
                  {mainStore.transform.mute ? <BsVolumeMute /> : <BsVolumeUp />}
                  <span>{mainStore.transform.mute ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  className={styles.toolButton}
                  title="พลิกแนวนอน"
                  onClick={() => {
                    runInAction(() => {
                      const { flipH, area } = mainStore.transform;
                      mainStore.transform = {
                        ...mainStore.transform,
                        flipH: !flipH,
                        area: area
                          ? [
                              video.videoWidth - area[2] - area[0],
                              area[1],
                              area[2],
                              area[3],
                            ]
                          : undefined,
                      };
                    });
                  }}
                  type="button"
                >
                  <BsSymmetryVertical />
                  <span>Flip H</span>
                </button>
                <button
                  className={styles.toolButton}
                  title="พลิกแนวตั้ง"
                  onClick={() => {
                    runInAction(() => {
                      const { flipV, area } = mainStore.transform;
                      mainStore.transform = {
                        ...mainStore.transform,
                        flipV: !flipV,
                        area: area
                          ? [
                              area[0],
                              video.videoHeight - area[3] - area[1],
                              area[2],
                              area[3],
                            ]
                          : undefined,
                      };
                    });
                  }}
                  type="button"
                >
                  <BsSymmetryHorizontal />
                  <span>Flip V</span>
                </button>
              </div>
            }
            video={video}
            onChange={time => {
              runInAction(() => {
                mainStore.transform = {
                  ...mainStore.transform,
                  time,
                };
              });
            }}
          />
        </div>

        <div className={styles.previewPanel}>
          <VideoCrop
            ratioName={ratioName}
            transform={mainStore.transform}
            video={video}
            onChange={area =>
              runInAction(() => {
                mainStore.transform = {
                  ...mainStore.transform,
                  area,
                };
              })
            }
          />
        </div>
      </div>
    </div>
  );
});
