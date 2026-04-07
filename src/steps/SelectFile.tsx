import React from 'react';
import { observer } from 'mobx-react-lite';

import styles from './SelectFile.module.scss';
import { mainStore } from '../stores/main';
import { PrepareProgress } from '../components/PrepareProgress';

export const SelectFile: React.FC = observer(() => {
  return (
    <div className={styles.step}>
      {mainStore.fileLoading ? (
        <PrepareProgress />
      ) : (
        <>
          <label>
            <span className={styles.eyebrow}>{mainStore.t('importVideo')}</span>
            <input
              type="file"
              accept="video/*,.mkv,.mov,.mp4,.m4v,.mk3d,.wmv,.asf,.mxf,.ts,.m2ts,.3gp,.3g2,.flv,.webm,.ogv,.rmvb,.avi"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) {
                  mainStore.loadVideo(file);
                }
                e.target.value = '';
              }}
            />
            <span>{mainStore.t('selectVideoFile')}</span>
          </label>
        </>
      )}
      <div className={styles.notes}>
        <p>{mainStore.t('selectedFileNotes')}</p>
        <p>{mainStore.t('selectedFilePrivacy')}</p>
      </div>
    </div>
  );
});
