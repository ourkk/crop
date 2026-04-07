import React from 'react';
import { observer } from 'mobx-react-lite';

import './index.scss';
import { AppLanguage } from './i18n';
import { Select } from './components/ui/Select';
import { SelectFile } from './steps/SelectFile';
import { mainStore } from './stores/main';
import { Crop } from './steps/Crop';
import { Render } from './steps/Render';

export const App: React.FC = observer(() => {
  const { language, step } = mainStore;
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

  React.useEffect(() => {
    if (step !== 2) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [step]);

  React.useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  if (!mainStore.hydrated) {
    return (
      <div className="app">
        <main>
          <div>{mainStore.t('restoringLatestWork')}</div>
        </main>
      </div>
    );
  }

  return (
    <div className={step === 1 ? 'app app--editor' : 'app'}>
      {step !== 1 && (
        <div className="appToolbar">
          <Select<AppLanguage>
            aria-label={mainStore.t('appLanguage')}
            className="appLanguage"
            label={mainStore.t('appLanguage')}
            onChange={value => {
              mainStore.setLanguage(value);
            }}
            options={languageOptions}
            value={language}
          />
        </div>
      )}
      <main>
        {step === 0 && <SelectFile />}
        {step === 1 && <Crop />}
        {step === 2 && <Render />}
      </main>
    </div>
  );
});
