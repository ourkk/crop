import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockStore } = vi.hoisted(() => ({
  mockStore: {
    hydrated: true,
    language: 'en',
    setLanguage: vi.fn(),
    step: 2,
    t: (key: string) =>
      (
        {
          appLanguage: 'Language',
          languageEnglish: 'English',
          languageThai: 'Thai',
          restoringLatestWork: 'Restoring your last session...',
        } as Record<string, string>
      )[key] ?? key,
  },
}));

vi.mock('mobx-react-lite', () => ({
  observer: <T extends React.FC>(component: T) => component,
}));

vi.mock('./stores/main', () => ({
  mainStore: mockStore,
}));

vi.mock('./steps/SelectFile', () => ({
  SelectFile: () => React.createElement('div', {}, 'select-screen'),
}));

vi.mock('./steps/Crop', () => ({
  Crop: () => React.createElement('div', {}, 'editor-screen'),
}));

vi.mock('./steps/Render', () => ({
  Render: () => React.createElement('div', {}, 'export-screen'),
}));

import { App } from './App';

function renderApp() {
  const container = document.createElement('div');
  const root = createRoot(container);

  document.body.appendChild(container);

  act(() => {
    root.render(React.createElement(App));
  });

  return { container, root };
}

beforeEach(() => {
  mockStore.hydrated = true;
  mockStore.language = 'en';
  mockStore.step = 2;
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('App', () => {
  it('registers a refresh confirmation while the export screen is open', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    const { root } = renderApp();
    const beforeUnloadCall = addSpy.mock.calls.find(
      ([eventName]) => eventName === 'beforeunload',
    );

    expect(beforeUnloadCall).toBeDefined();

    const handler = beforeUnloadCall?.[1] as EventListener;
    const event = new Event('beforeunload', {
      cancelable: true,
    }) as BeforeUnloadEvent;

    Object.defineProperty(event, 'returnValue', {
      configurable: true,
      value: undefined,
      writable: true,
    });

    handler(event);

    expect(event.defaultPrevented).toBe(true);
    expect(event.returnValue).toBe('');

    act(() => {
      root.unmount();
    });

    expect(removeSpy).toHaveBeenCalledWith('beforeunload', handler);
  });

  it('shows a restore message until the last session has been hydrated', () => {
    mockStore.hydrated = false;
    mockStore.step = 1;

    const { container, root } = renderApp();

    expect(container.textContent).toContain('Restoring your last session...');

    act(() => {
      root.unmount();
    });
  });

  it('updates the language through the global selector', () => {
    const { container, root } = renderApp();
    const languageSelect = container.querySelector(
      'select[aria-label="Language"]',
    ) as HTMLSelectElement | null;

    expect(languageSelect).not.toBeNull();

    act(() => {
      languageSelect!.value = 'th';
      languageSelect!.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(mockStore.setLanguage).toHaveBeenCalledWith('th');

    act(() => {
      root.unmount();
    });
  });

  it('does not render the global language selector on the editor screen', () => {
    mockStore.step = 1;

    const { container, root } = renderApp();

    expect(container.querySelector('select[aria-label="Language"]')).toBeNull();

    act(() => {
      root.unmount();
    });
  });
});
