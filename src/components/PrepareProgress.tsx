import React from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';

import styles from './PrepareProgress.module.scss';
import { Button } from './ui/Button';
import { mainStore } from '../stores/main';

export const PrepareProgress: React.FC = observer(() => {
  const { ffmpeg, fileLoading } = mainStore;

  if (!fileLoading) {
    return null;
  }

  if (!ffmpeg.loaded) {
    return (
      <div className={styles.progress}>
        <div className={styles.actions}>
          <Button
            variant="secondary"
            onClick={() => {
              runInAction(() => {
                ffmpeg.onLoadCallback = undefined;
                mainStore.fileLoading = false;
              });
            }}
          >
            <span>{mainStore.t('cancel')}</span>
          </Button>
        </div>
        <div className={styles.info}>
          <span>{mainStore.t('preparingPreviewLoad')}</span>
          <progress value={ffmpeg.loadProgress} max={1} />
        </div>
      </div>
    );
  }

  if (ffmpeg.running) {
    return (
      <div className={styles.progress}>
        <div className={styles.actions}>
          <Button
            variant="secondary"
            onClick={() => {
              runInAction(() => {
                ffmpeg.cancel();
                mainStore.fileLoading = false;
              });
            }}
          >
            <span>{mainStore.t('cancel')}</span>
          </Button>
        </div>
        <div className={styles.info}>
          <span>{mainStore.t('preparingPreviewProcess')}</span>
          <progress value={ffmpeg.execProgress} max={1} />
          <pre>{ffmpeg.output}</pre>
        </div>
      </div>
    );
  }

  return <div className={styles.loading}>{mainStore.t('loading')}</div>;
});
