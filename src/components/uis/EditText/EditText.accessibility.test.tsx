import '@testing-library/jest-native/extend-expect';

import React from 'react';
import {AccessibilityInfo, Platform, Text} from 'react-native';
import {render, within} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import type {EditTextProps} from './EditText';
import {EditText} from './EditText';

const renderInput = (props: EditTextProps = {}): ReturnType<typeof render> =>
  render(createComponent(<EditText testID="input" {...props} />));

type TestInstance = ReturnType<ReturnType<typeof render>['getByTestId']>;

/** The nearest host view above a node: the one that carries the styles. */
const hostParent = (node: TestInstance): TestInstance => {
  let parent = node.parent;

  while (parent && typeof parent.type !== 'string') parent = parent.parent;
  if (!parent) throw new Error('The node has no host parent');

  return parent;
};

describe('[EditText] required and invalid on native', () => {
  it('runs as a native platform', () => {
    expect(Platform.OS).not.toBe('web');
  });

  it('has no hint on a plain field', () => {
    const view = renderInput({label: 'Email', placeholder: 'you@example.com'});

    expect(view.getByTestId('input').props.accessibilityHint).toBeUndefined();
  });

  it('says that the field is required in the hint', () => {
    const view = renderInput({label: 'Email', required: true});

    expect(view.getByTestId('input')).toHaveProp(
      'accessibilityHint',
      'Required',
    );
    expect(view.getByTestId('input')).toHaveProp('accessibilityLabel', 'Email');
  });

  it('says that the field is invalid in the hint while it has an error', () => {
    const view = renderInput({label: 'Email', error: 'Enter an email'});

    expect(view.getByTestId('input')).toHaveProp(
      'accessibilityHint',
      'Invalid',
    );
  });

  it('says both when a required field has an error', () => {
    const view = renderInput({
      label: 'Email',
      required: true,
      error: () => <></>,
    });

    expect(view.getByTestId('input')).toHaveProp(
      'accessibilityHint',
      'Required. Invalid',
    );
  });

  it('keeps a hint the caller gives', () => {
    const view = renderInput({
      label: 'Email',
      required: true,
      error: 'Enter an email',
      textInputProps: {accessibilityHint: 'We send the receipt here'},
    });

    expect(view.getByTestId('input')).toHaveProp(
      'accessibilityHint',
      'We send the receipt here',
    );
  });

  it('sets no web attribute on native', () => {
    const view = renderInput({required: true, error: 'Enter an email'});

    expect(view.getByTestId('input').props['aria-required']).toBeUndefined();
    expect(view.getByTestId('input').props['aria-invalid']).toBeUndefined();
  });

  describe('error announcement', () => {
    const liveRegion = (view: ReturnType<typeof render>): TestInstance => {
      const [region] = view.root.findAll(
        (node) =>
          typeof node.type === 'string' &&
          node.props.accessibilityLiveRegion === 'polite',
      );

      if (!region) throw new Error('The field has no live region');

      return region;
    };

    it('keeps a polite live region ready before there is an error', () => {
      const view = renderInput();

      // An empty region takes no part in the layout.
      expect(liveRegion(view)).toHaveStyle({position: 'absolute'});
      expect(liveRegion(view)).toHaveProp('collapsable', false);
      expect(hostParent(liveRegion(view))).toHaveStyle({position: 'absolute'});
    });

    it('puts a string error into the region that was already there', () => {
      const view = renderInput();

      view.rerender(
        createComponent(<EditText error="Enter an email" testID="input" />),
      );

      expect(within(liveRegion(view)).getByText('Enter an email')).toBeTruthy();
      expect(liveRegion(view)).toHaveStyle({flex: 1});
      expect(hostParent(liveRegion(view))).toHaveStyle({
        flexDirection: 'row',
        marginTop: 6,
      });
    });

    it('leaves an error drawn by a function outside the region', () => {
      const view = renderInput({error: () => <Text>Custom error</Text>});

      expect(view.getByText('Custom error')).toBeTruthy();
      expect(within(liveRegion(view)).queryByText('Custom error')).toBeNull();
      expect(liveRegion(view)).toHaveStyle({position: 'absolute'});
    });

    it('keeps the counter on the trailing side when there is no error', () => {
      const view = renderInput({maxLength: 10, value: 'abc'});

      expect(hostParent(view.getByText('3/10'))).toHaveStyle({
        flexDirection: 'row-reverse',
      });
      expect(liveRegion(view)).toHaveStyle({position: 'absolute'});
    });
  });
});

describe('[EditText] words and announcements', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads required and invalid in the words of `labels`', () => {
    const view = renderInput({
      error: '이메일을 입력하세요',
      label: '이메일',
      labels: {required: '필수', invalid: '올바르지 않음'},
      required: true,
    });

    expect(view.getByTestId('input')).toHaveProp(
      'accessibilityHint',
      '필수. 올바르지 않음',
    );
  });

  it('announces a string error on iOS, which has no live regions', () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
    const view = renderInput({label: 'Email'});

    expect(announce).not.toHaveBeenCalled();

    view.rerender(
      createComponent(
        <EditText error="Enter an email" label="Email" testID="input" />,
      ),
    );

    expect(announce).toHaveBeenCalledWith('Enter an email');
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('leaves the announcement to the live region on Android', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);

    renderInput({error: 'Enter an email', label: 'Email'});

    expect(announce).not.toHaveBeenCalled();
  });
});
