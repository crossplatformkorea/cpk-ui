/**
 * @jest-environment jsdom
 */
// This file runs in jsdom; the project `lib` has no DOM types.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';

// Render through react-native-web, as a web build does.
jest.mock('react-native', () => jest.requireActual('react-native-web'));
// The web test project has no Expo runtime: none for the haptics of Button,
// and none to load the icon font of the close button.
jest.mock('expo-haptics', () => ({impactAsync: jest.fn()}));
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(true),
}));

import {Pressable, Text} from 'react-native';
import {AlertDialog, type AlertDialogProps} from './AlertDialog';
import {ThemeProvider} from '../../../providers/ThemeProvider';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

describe('[AlertDialog] web', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const open = (props: AlertDialogProps = {}): void => {
    act(() => {
      root.render(
        <ThemeProvider>
          <AlertDialog
            body="Body"
            title="Delete the draft?"
            visible
            {...props}
          />
        </ThemeProvider>,
      );
    });
    // The modal takes the focus once its fade-in has ended. jsdom runs no
    // CSS animation, so the test ends it.
    act(() => {
      document
        .querySelector('[role="presentation"]')
        ?.parentElement?.dispatchEvent(
          new Event('animationend', {bubbles: true}),
        );
    });
  };

  const backdrop = (): HTMLElement => {
    const node = document.querySelector<HTMLElement>(
      '[data-testid="alert-dialog-backdrop"]',
    );

    if (!node) throw new Error('no backdrop');

    return node;
  };

  const action = (label: string): React.JSX.Element => (
    <Pressable key={label} role="button">
      <Text>{label}</Text>
    </Pressable>
  );

  it('keeps the area outside out of the tab order and the accessibility tree', () => {
    open();

    expect(backdrop().hasAttribute('tabindex')).toBe(false);
    expect(backdrop().hasAttribute('role')).toBe(false);
    expect(backdrop().getAttribute('aria-hidden')).toBe('true');

    // Not focusable from a script either, which is how the focus trap of the
    // modal picks the element that gets focus.
    backdrop().focus();
    expect(document.activeElement).not.toBe(backdrop());
  });

  it('puts focus on the close button when the dialog opens', () => {
    open({actions: [action('Keep'), action('Delete')]});

    const dialog = document.querySelector('[role="alertdialog"]');

    expect(dialog?.contains(document.activeElement)).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Close dialog',
    );
  });

  it('puts focus on the first action when there is no close button', () => {
    open({
      actions: [action('Keep'), action('Delete')],
      showCloseButton: false,
    });

    expect(document.activeElement?.textContent).toBe('Keep');
  });

  it('closes on a click outside, and not with closeOnTouchOutside off', () => {
    const onClose = jest.fn();
    const click = (): void => {
      act(() => {
        backdrop().dispatchEvent(
          new MouseEvent('mousedown', {bubbles: true, cancelable: true}),
        );
        backdrop().dispatchEvent(
          new MouseEvent('mouseup', {bubbles: true, cancelable: true}),
        );
      });
    };

    open({onClose});
    click();
    expect(onClose).toHaveBeenCalledTimes(1);

    open({closeOnTouchOutside: false, onClose});
    click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
