import '@testing-library/jest-native/extend-expect';

import React from 'react';
import {Platform, ScrollView, StyleSheet, Text} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import AlertDialog, {
  type AlertDialogContext,
  type AlertDialogOptions,
} from './AlertDialog';
import {Button} from '../../uis/Button/Button';

const hidden = {includeHiddenElements: true};

describe('[AlertDialog] area outside', () => {
  it('is a pointer target only, not an accessibility element', () => {
    const view = render(
      createComponent(<AlertDialog body="Body" title="Title" visible />),
    );
    const backdrop = view.getByTestId('alert-dialog-backdrop', hidden);

    expect(backdrop.props.accessible).toBe(false);
    expect(backdrop.props['aria-hidden']).toBe(true);
    expect(backdrop.props.importantForAccessibility).toBe('no');
    expect(backdrop.props.accessibilityRole).toBeUndefined();
    expect(backdrop.props.focusable).toBeUndefined();
    // It takes the touch that starts on it.
    expect(backdrop.props.onStartShouldSetResponder()).toBe(true);
  });
});

describe('[AlertDialog] accessible names', () => {
  it('keeps the English defaults', () => {
    const view = render(
      createComponent(
        <AlertDialog body="Body" title={<Text>T</Text>} visible />,
      ),
    );

    expect(view.getByLabelText('Alert dialog')).toBeTruthy();
    expect(view.getByRole('button', {name: 'Close dialog'})).toBeTruthy();
  });

  it('names the dialog and the close button with the given labels', () => {
    const view = render(
      createComponent(
        <AlertDialog
          accessibilityLabel="알림"
          body="Body"
          closeAccessibilityLabel="닫기"
          title={<Text>T</Text>}
          visible
        />,
      ),
    );

    expect(view.getByLabelText('알림')).toBeTruthy();
    expect(view.getByRole('button', {name: '닫기'})).toBeTruthy();
    expect(view.queryByLabelText('Alert dialog')).toBeNull();
    expect(view.queryByRole('button', {name: 'Close dialog'})).toBeNull();
  });

  it('prefers a string title to accessibilityLabel', () => {
    const view = render(
      createComponent(
        <AlertDialog accessibilityLabel="Dialog" title="Delete?" visible />,
      ),
    );

    expect(view.getByLabelText('Delete?')).toBeTruthy();
    expect(view.queryByLabelText('Dialog')).toBeNull();
  });

  it('takes both labels through open()', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() =>
      dialog.current?.open({
        accessibilityLabel: 'Aviso',
        closeAccessibilityLabel: 'Cerrar',
        renderBody: () => <Text>Cuerpo</Text>,
      }),
    );

    expect(view.getByLabelText('Aviso')).toBeTruthy();
    expect(view.getByRole('button', {name: 'Cerrar'})).toBeTruthy();
  });
});

describe('[AlertDialog] open with nothing to show', () => {
  // What a JavaScript caller, or a cast, can still pass.
  const openWith = (
    dialog: React.RefObject<AlertDialogContext | null>,
    options?: AlertDialogOptions,
  ): void => {
    (
      dialog.current?.open as
        ((alertDialogOptions?: AlertDialogOptions) => void) | undefined
    )?.(options);
  };

  const isOpen = (view: ReturnType<typeof render>): boolean =>
    view.queryByTestId('alert-dialog-overlay', hidden) !== null;

  it('stays closed for a call with no options', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => openWith(dialog));

    expect(isOpen(view)).toBe(false);
  });

  it('stays closed for options without content', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => openWith(dialog, {size: 'large', showCloseButton: false}));

    expect(isOpen(view)).toBe(false);
  });

  it('stays closed for an empty list of actions', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => openWith(dialog, {actions: [], showCloseButton: false}));

    expect(isOpen(view)).toBe(false);
  });

  it('does not bring back the dialog that was just closed', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => dialog.current?.open({title: 'Delete?'}));
    expect(isOpen(view)).toBe(true);

    act(() => dialog.current?.close());
    // Inside the 300 ms in which the closed dialog keeps its options.
    act(() => openWith(dialog));

    expect(isOpen(view)).toBe(false);
  });

  it.each<[string, AlertDialogOptions]>([
    ['a title', {title: 'Title'}],
    ['a body', {body: 'Body'}],
    ['actions', {actions: [<Button key="ok" text="OK" />]}],
    ['renderHeader', {renderHeader: () => <Text>Header</Text>}],
    ['renderBody', {renderBody: () => <Text>Body</Text>}],
    ['renderActions', {renderActions: () => [<Button key="ok" text="OK" />]}],
  ])('opens with only %s', (_name, options) => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => dialog.current?.open(options));

    expect(isOpen(view)).toBe(true);
  });
});

describe('[AlertDialog] style', () => {
  it('styles the layer that fills the window, after the scrim color', () => {
    const view = render(
      createComponent(
        <AlertDialog
          style={{alignItems: 'flex-start', paddingTop: 80}}
          title="Title"
          visible
        />,
      ),
    );

    expect(
      StyleSheet.flatten(
        view.getByTestId('alert-dialog-overlay', hidden).props.style,
      ),
    ).toMatchObject({
      alignItems: 'flex-start',
      backgroundColor: 'rgba(0,0,0,0.2)',
      paddingTop: 80,
    });
  });

  it('can replace the scrim color', () => {
    const view = render(
      createComponent(
        <AlertDialog
          style={{backgroundColor: 'rgba(0,0,64,0.5)'}}
          title="Title"
          visible
        />,
      ),
    );

    expect(
      StyleSheet.flatten(
        view.getByTestId('alert-dialog-overlay', hidden).props.style,
      ).backgroundColor,
    ).toBe('rgba(0,0,64,0.5)');
  });
});

describe('[AlertDialog] closing from outside', () => {
  it('closes an imperative dialog on a press outside', () => {
    const dialog = React.createRef<AlertDialogContext>();
    const view = render(createComponent(<AlertDialog ref={dialog} />));

    act(() => dialog.current?.open({title: 'Delete?'}));
    fireEvent(
      view.getByTestId('alert-dialog-backdrop', hidden),
      'responderRelease',
    );
    act(() => jest.advanceTimersByTime(400));

    expect(view.queryByText('Delete?', hidden)).toBeNull();
  });
});

describe('[AlertDialog] long body', () => {
  it('scrolls a text body, so the title and the actions stay on screen', () => {
    const view = render(
      createComponent(
        <AlertDialog
          actions={[<Button key="ok" text="OK" />]}
          body={'Terms and conditions. '.repeat(200)}
          title="Terms"
          visible
        />,
      ),
    );
    const scroll = view.UNSAFE_getByType(ScrollView);

    expect(
      scroll.findAll(({props}) => /Terms and/.test(String(props.children)))
        .length,
    ).toBeGreaterThan(0);
    expect(view.getByText(/Terms and conditions/)).toBeTruthy();
    // The card stops short of the window, and the body gives way.
    expect(
      StyleSheet.flatten(view.getByLabelText('Terms').props.style).maxHeight,
    ).toBe('90%');
  });

  it('leaves an element body as it is, which may be a list of its own', () => {
    const view = render(
      createComponent(
        <AlertDialog body={<Text>Custom</Text>} title="Title" visible />,
      ),
    );

    expect(view.UNSAFE_queryByType(ScrollView)).toBeNull();
    expect(
      StyleSheet.flatten(view.getByLabelText('Title').props.style).maxHeight,
    ).toBeUndefined();
  });
});

describe('[AlertDialog] keyboard and a long body', () => {
  afterEach(() => jest.restoreAllMocks());

  const measured = (bodyHeight: number): number | undefined => {
    const view = render(
      createComponent(<AlertDialog body="Body" title="Title" visible />),
    );
    const scroll = view.UNSAFE_getByType(ScrollView);

    fireEvent(scroll, 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 300, height: 400}},
    });
    fireEvent(scroll, 'contentSizeChange', 300, bodyHeight);

    return (view.UNSAFE_getByType(ScrollView).props as {tabIndex?: number})
      .tabIndex;
  };

  it('makes a body that scrolls a tab stop on the web', () => {
    // Not every browser lets the keyboard into a scroll view by itself.
    jest.replaceProperty(Platform, 'OS', 'web');

    expect(measured(900)).toBe(0);
  });

  it('leaves a body that fits out of the tab order', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    expect(measured(400)).toBeUndefined();
  });
});
