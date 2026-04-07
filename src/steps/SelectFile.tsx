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
            <span>เลือกไฟล์วิดีโอ</span>
          </label>
        </>
      )}
      <div className={styles.notes}>
        <p>รองรับไฟล์วิดีโอทั่วไป เช่น MP4, MOV, MKV, AVI และ WebM</p>
        <p>การ trim, crop และส่งออกทำงานในเบราว์เซอร์ ไฟล์ไม่ถูกอัปโหลดออกจากเครื่อง</p>
      </div>
    </div>
  );
});
