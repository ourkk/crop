import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockStore } = vi.hoisted(() => ({
  mockStore: {
    hydrated: true,
    step: 2,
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

    expect(container.textContent).toContain('กำลังกู้คืนงานล่าสุด...');

    act(() => {
      root.unmount();
    });
  });
});
