import React from 'react';
import { observer } from 'mobx-react-lite';

import './index.scss';
import { SelectFile } from './steps/SelectFile';
import { mainStore } from './stores/main';
import { Crop } from './steps/Crop';
import { Render } from './steps/Render';

export const App: React.FC = observer(() => {
  const step = mainStore.step;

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

  if (!mainStore.hydrated) {
    return (
      <div className="app">
        <main>
          <div>กำลังกู้คืนงานล่าสุด...</div>
        </main>
      </div>
    );
  }

  return (
    <div className={step === 1 ? 'app app--editor' : 'app'}>
      <main>
        {step === 0 && <SelectFile />}
        {step === 1 && <Crop />}
        {step === 2 && <Render />}
      </main>
    </div>
  );
});
