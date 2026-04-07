import React, { useState } from 'react';
import clsx from 'clsx';
import { observer } from 'mobx-react-lite';
import {
  BsArrowLeft,
  BsClipboard,
  BsClipboardCheck,
  BsDownload,
} from 'react-icons/bs';
import { runInAction } from 'mobx';

import styles from './Render.module.scss';
import { mainStore } from '../stores/main';
import { Slider } from '../components/Slider';
import { Button } from '../components/ui/Button';
import { ExportFormat, buildExportConfig } from './renderExport';

export const Render: React.FC = observer(() => {
  const [copiedFormat, setCopiedFormat] = useState<ExportFormat | undefined>();
  const [logVisible, setLogVisible] = useState(false);
  const [pendingFormat, setPendingFormat] = useState<ExportFormat>('mp4');

  const { ffmpeg, file, outputFormat, outputUrl, video } = mainStore;

  const fileSizeGB = file ? file.size / (1024 * 1024 * 1024) : 0;
  const isLargeFile = fileSizeGB > 1.95;

  if (!ffmpeg.loaded) {
    return (
      <div className={styles.loading}>
        <span>{mainStore.t('loadingFfmpeg')}</span>
        <progress value={ffmpeg.loadProgress} max={1} />
      </div>
    );
  }

  if (!video) {
    return (
      <div>
        <span>{mainStore.t('noVideoSelected')}</span>
      </div>
    );
  }

  const { area, scale = 1 } = mainStore.transform;
  const x = Math.trunc((scale * (area ? area[0] : 0)) / 2) * 2;
  const y = Math.trunc((scale * (area ? area[1] : 0)) / 2) * 2;
  const width =
    Math.trunc((scale * (area ? area[2] : video.videoWidth)) / 2) * 2;
  const height =
    Math.trunc((scale * (area ? area[3] : video.videoHeight)) / 2) * 2;

  const exportContext = {
    fileName: file?.name,
    height,
    transform: mainStore.transform,
    videoDuration: video.duration,
    videoHeight: video.videoHeight,
    videoWidth: video.videoWidth,
    width,
    x,
    y,
  };

  const mp4Export = buildExportConfig('mp4', exportContext);
  const gifExport = buildExportConfig('gif', exportContext);
  const activeExport = outputFormat === 'gif' ? gifExport : mp4Export;

  const copyToClipboard = async (format: ExportFormat) => {
    const exportConfig = format === 'gif' ? gifExport : mp4Export;

    try {
      await navigator.clipboard.writeText(exportConfig.command);
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat(undefined), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const runExport = async (format: ExportFormat) => {
    const exportConfig = format === 'gif' ? gifExport : mp4Export;

    setPendingFormat(format);
    mainStore.clearOutput();

    const newFile = await ffmpeg.exec(mainStore.file!, exportConfig.args, {
      mimeType: exportConfig.mimeType,
      outputName: exportConfig.outputName,
    });

    runInAction(() => {
      mainStore.setOutputFile(newFile, format);
    });
  };

  const renderCommandBox = (format: ExportFormat) => {
    const exportConfig = format === 'gif' ? gifExport : mp4Export;
    const copied = copiedFormat === format;

    return (
      <div className={styles.commandSection}>
        <h4>{format === 'gif' ? mainStore.t('exportGif') : mainStore.t('exportMp4')}</h4>
        {format === 'gif' && <p>{mainStore.t('gifOptimizedHint')}</p>}
        <div className={styles.commandBox}>
          <pre>{exportConfig.command}</pre>
          <Button
            className={styles.copyButton}
            compact
            onClick={() => {
              void copyToClipboard(format);
            }}
            title={copied ? mainStore.t('copiedCommand') : mainStore.t('copyCommand')}
            variant="secondary"
            type="button"
          >
            {copied ? <BsClipboardCheck /> : <BsClipboard />}
          </Button>
        </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className={styles.settings}>
      <div>
        {mainStore.t('resolution')}: {width}px x {height}px
      </div>
      <div>
        {mainStore.t('scale')}: {Math.round(scale * 100) / 100}
        <Slider
          max={1}
          min={0.1}
          onChange={value => {
            runInAction(() => {
              mainStore.transform.scale = value;
            });
          }}
          value={scale}
        />
      </div>
      <div>
        <label>
          <input
            checked={mainStore.transform.reEncode ?? true}
            onChange={event => {
              runInAction(() => {
                mainStore.transform.reEncode = event.target.checked;
              });
            }}
            type="checkbox"
          />
          <span>{mainStore.t('reEncodeVideo')}</span>
        </label>
      </div>
      <div className={styles.hint}>{mainStore.t('gifOptimizedHint')}</div>
    </div>
  );

  if (isLargeFile) {
    return (
      <div className={styles.step}>
        <div className={styles.actions}>
          <Button
            onClick={() => {
              mainStore.goToEditor();
            }}
            variant="secondary"
            type="button"
          >
            <BsArrowLeft />
            <span>{mainStore.t('backToEdit')}</span>
          </Button>
        </div>
        {renderSettings()}
        <div className={styles.largeFileWarning}>
          <h3>{mainStore.t('largeFileTitle')}</h3>
          <p>
            {mainStore.t('largeFileDescription', {
              size: fileSizeGB.toFixed(2),
            })}
          </p>
          <p>{mainStore.t('largeFileWasm')}</p>

          <div className={styles.instructions}>
            <h4>{mainStore.t('largeFileTerminalTitle')}</h4>
            <p>{mainStore.t('largeFileTerminalHint')}</p>
          </div>

          {renderCommandBox('mp4')}
          {renderCommandBox('gif')}

          <div className={styles.instructions}>
            <h4>{mainStore.t('howTo')}</h4>
            <ol>
              <li>
                {mainStore.t('installFfmpeg')}{' '}
                <a
                  href="https://ffmpeg.org/download.html"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  ffmpeg.org/download.html
                </a>
              </li>
              <li>{mainStore.t('openTerminal')}</li>
              <li>{mainStore.t('terminalGoToFolder')}</li>
              <li>{mainStore.t('pasteCommand')}</li>
              <li>{mainStore.t('waitForCompletion')}</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.step}>
      {ffmpeg.running ? (
        <>
          <div className={styles.actions}>
            <Button
              onClick={() => {
                ffmpeg.cancel();
              }}
              variant="secondary"
              type="button"
            >
              <span>{mainStore.t('cancel')}</span>
            </Button>
          </div>
          <div className={styles.info}>
            <span>
              {pendingFormat === 'gif'
                ? mainStore.t('processingGif')
                : mainStore.t('processing')}
            </span>
            <progress value={ffmpeg.execProgress} max={1} />
            <pre>{ffmpeg.output}</pre>
          </div>
        </>
      ) : (
        <>
          {!outputUrl && renderSettings()}
          <div className={styles.actions}>
            <Button
              onClick={() => {
                mainStore.goToEditor();
              }}
              variant="secondary"
              type="button"
            >
              <BsArrowLeft />
              <span>{mainStore.t('backToEdit')}</span>
            </Button>
            <Button
              onClick={() => {
                void runExport('mp4');
              }}
              type="button"
            >
              <span>{mainStore.t('exportMp4')}</span>
            </Button>
            <Button
              onClick={() => {
                void runExport('gif');
              }}
              variant="secondary"
              type="button"
            >
              <span>{mainStore.t('exportGif')}</span>
            </Button>
            {outputUrl && (
              <a
                className={clsx('button', styles.download)}
                download={activeExport.downloadName}
                href={outputUrl}
              >
                <BsDownload />
                <span>{mainStore.t('download')}</span>
              </a>
            )}
          </div>
        </>
      )}

      {outputUrl && !ffmpeg.running && (
        <div>
          {outputFormat === 'gif' ? (
            <img
              alt={mainStore.t('exportGif')}
              className={styles.previewImage}
              src={outputUrl}
            />
          ) : (
            <video controls src={outputUrl} />
          )}
        </div>
      )}

      {!!ffmpeg.log && (
        <div className={styles.info}>
          <Button
            onClick={() => {
              setLogVisible(value => !value);
            }}
            variant="secondary"
            type="button"
          >
            {logVisible ? mainStore.t('hideLog') : mainStore.t('showLog')}
          </Button>
          {logVisible && <pre>{ffmpeg.log}</pre>}
        </div>
      )}
    </div>
  );
});
