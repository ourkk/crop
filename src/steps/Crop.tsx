import React, { useCallback, useEffect, useState } from 'react';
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
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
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

type RatioName = 'free' | '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9';

export const Crop: React.FC = observer(() => {
  const video = mainStore.video;
  const [playing, setPlaying] = useState(!video?.paused);
  const [ratioName, setRatioName] = useState<RatioName>('free');
  const languageOptions = [
    {
      label: mainStore.t('languageEnglish'),
      value: 'en' as const,
    },
    {
      label: mainStore.t('languageThai'),
      value: 'th' as const,
    },
  ];
  const ratioOptions = [
    { label: mainStore.t('ratioFree'), value: 'free' as const },
    { label: '1:1', value: '1:1' as const },
    { label: '2:3', value: '2:3' as const },
    { label: '3:2', value: '3:2' as const },
    { label: '3:4', value: '3:4' as const },
    { label: '4:3', value: '4:3' as const },
    { label: '9:16', value: '9:16' as const },
    { label: '16:9', value: '16:9' as const },
  ];

  const togglePlayback = useCallback(() => {
    if (!video) {
      return;
    }

    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  }, [video]);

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
  }, [togglePlayback, video]);

  if (!video) {
    return (
      <div>
        <span>{mainStore.t('noVideoSelected')}</span>
      </div>
    );
  }

  return (
    <div className={styles.step}>
      <div className={styles.shell}>
        <div className={styles.topbar}>
          <div className={styles.heading}>
            <span className={styles.windowLabel}>{mainStore.t('editor')}</span>
            <span className={styles.windowHint}>
              {mainStore.t('editorHint')}
            </span>
          </div>
          <div className={styles.controls}>
            <Select
              aria-label={mainStore.t('appLanguage')}
              className={styles.toolbarSelect}
              label={mainStore.t('appLanguage')}
              onChange={value => {
                mainStore.setLanguage(value);
              }}
              options={languageOptions}
              value={mainStore.language}
            />
            <div className={styles.group}>
              <Button
                className={styles.toolbarButton}
                onClick={() => {
                  void mainStore.selectNewFile();
                }}
                title={mainStore.t('back')}
                variant="secondary"
              >
                <span>{mainStore.t('back')}</span>
              </Button>
              <Button
                className={styles.toolbarButton}
                onClick={() => {
                  mainStore.reset();
                }}
                title={mainStore.t('reset')}
                variant="secondary"
              >
                <BsArrowCounterclockwise />
                <span>{mainStore.t('reset')}</span>
              </Button>
              <Button
                className={styles.toolbarButton}
                onClick={() => {
                  mainStore.goToExport();
                }}
                title={mainStore.t('submit')}
                variant="accent"
              >
                <BsCheck />
                <span>{mainStore.t('submit')}</span>
              </Button>
            </div>
          </div>
        </div>

        <div className={styles.timelinePanel}>
          <VideoTrim
            labels={{
              duration: mainStore.t('duration'),
              help: mainStore.t('trimHelp'),
              trim: mainStore.t('trim'),
            }}
            onChange={time => {
              runInAction(() => {
                mainStore.transform = {
                  ...mainStore.transform,
                  time,
                };
              });
            }}
            time={mainStore.transform.time}
            toolbarControls={
              <div className={styles.timelineTools}>
                <Button
                  className={styles.toolbarButton}
                  onClick={togglePlayback}
                  title={playing ? mainStore.t('pause') : mainStore.t('play')}
                  variant="secondary"
                >
                  {playing ? <BsPause /> : <BsPlay />}
                  <span>
                    {playing ? mainStore.t('pause') : mainStore.t('play')}
                  </span>
                </Button>
                <Select<RatioName>
                  className={styles.toolbarSelect}
                  data-testid="ratio-select"
                  label={mainStore.t('ratio')}
                  onChange={value => {
                    setRatioName(value);
                  }}
                  options={ratioOptions}
                  selectClassName={styles.toolbarSelectInput}
                  value={ratioName}
                />
                <Button
                  className={styles.toolbarButton}
                  title={
                    mainStore.transform.mute
                      ? mainStore.t('unmute')
                      : mainStore.t('mute')
                  }
                  variant="secondary"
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
                >
                  {mainStore.transform.mute ? <BsVolumeMute /> : <BsVolumeUp />}
                  <span>
                    {mainStore.transform.mute
                      ? mainStore.t('unmute')
                      : mainStore.t('mute')}
                  </span>
                </Button>
                <Button
                  className={styles.toolbarButton}
                  title={mainStore.t('flipH')}
                  variant="secondary"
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
                >
                  <BsSymmetryVertical />
                  <span>{mainStore.t('flipH')}</span>
                </Button>
                <Button
                  className={styles.toolbarButton}
                  title={mainStore.t('flipV')}
                  variant="secondary"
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
                >
                  <BsSymmetryHorizontal />
                  <span>{mainStore.t('flipV')}</span>
                </Button>
              </div>
            }
            video={video}
          />
        </div>

        <div className={styles.previewPanel}>
          <VideoCrop
            onChange={area =>
              runInAction(() => {
                mainStore.transform = {
                  ...mainStore.transform,
                  area,
                };
              })
            }
            ratioName={ratioName}
            transform={mainStore.transform}
            video={video}
          />
        </div>
      </div>
    </div>
  );
});
