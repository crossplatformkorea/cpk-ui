import React, {useEffect, useState, type ReactElement} from 'react';
import {flushSync} from 'react-dom';
import {View} from 'react-native';
// Metro resolves this name to src/impls/<BENCH_IMPL>.tsx. See metro.config.js.
import implementation from 'bench-implementation';

type Screen = 'list' | 'form' | 'update';

/** Milliseconds from the start of the work. */
type Timing = {
  /** Until React has rendered and committed the change. */
  commit: number;
  /** Until the browser has drawn the frame that shows it. */
  paint: number;
};

type Bench = {
  implementation: string;
  themes: boolean;
  mount: (screen: Screen) => Promise<Timing>;
  unmount: () => Promise<Timing>;
  rerender: (times: number) => Promise<Timing>;
  setDark: (dark: boolean) => Promise<Timing>;
};

declare global {
  interface Window {
    __bench?: Bench;
  }
}

const {Provider, useSetDark, List, Form, Update} = implementation;

const theme = {setDark: (_dark: boolean): void => {}};

/** Resolves after the browser has drawn the next frame. */
function nextPaint(): Promise<number> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      const channel = new MessageChannel();

      // A task queued from a frame callback runs after that frame is drawn.
      channel.port1.onmessage = () => resolve(performance.now());
      channel.port2.postMessage(null);
    });
  });
}

async function timed(work: () => void): Promise<Timing> {
  const start = performance.now();

  work();

  const commit = performance.now() - start;
  const paint = (await nextPaint()) - start;

  return {commit, paint};
}

/**
 * Holds the library's theme switch. It sits beside the screen, so a library
 * whose switch comes from a context does not re-render the screen through
 * the harness.
 */
function ThemeSwitch(): null {
  const setDark = useSetDark();

  useEffect(() => {
    theme.setDark = setDark;
  }, [setDark]);

  return null;
}

function Harness(): ReactElement {
  const [screen, setScreen] = useState<Screen | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    window.__bench = {
      implementation: implementation.name,
      themes: implementation.themes,
      mount: (next) => timed(() => flushSync(() => setScreen(next))),
      unmount: () => timed(() => flushSync(() => setScreen(null))),
      rerender: (times) =>
        timed(() => {
          for (let count = 0; count < times; count += 1) {
            flushSync(() => setTick((current) => current + 1));
          }
        }),
      setDark: (dark) => timed(() => flushSync(() => theme.setDark(dark))),
    };
  }, []);

  return (
    <View testID="screen">
      {screen === 'list' ? <List /> : null}
      {screen === 'form' ? <Form /> : null}
      {screen === 'update' ? <Update tick={tick} /> : null}
    </View>
  );
}

export default function App(): ReactElement {
  return (
    <Provider>
      <ThemeSwitch />
      <Harness />
    </Provider>
  );
}
