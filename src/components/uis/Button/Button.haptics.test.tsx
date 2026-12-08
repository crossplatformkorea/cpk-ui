import type * as HapticsModule from 'expo-haptics';
import {impactAsync} from 'expo-haptics';
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {IconButton} from '../IconButton/IconButton';
import {Button} from './Button';

const {ImpactFeedbackStyle} =
  jest.requireActual<typeof HapticsModule>('expo-haptics');

// test/testSetupEnv.ts fails a test on any unhandled rejection, so these also
// prove that a failed haptic never leaves one behind.
describe.each([
  [
    'Button',
    (onPress: () => void) => (
      <Button
        hapticFeedback={ImpactFeedbackStyle.Light}
        onPress={onPress}
        testID="target"
        text="Save"
      />
    ),
  ],
  [
    'IconButton',
    (onPress: () => void) => (
      <IconButton
        hapticFeedback={ImpactFeedbackStyle.Light}
        icon="Plus"
        onPress={onPress}
        testID="target"
      />
    ),
  ],
])('[%s] hapticFeedback', (_name, target) => {
  it('plays the impact after onPress runs', () => {
    const order: string[] = [];

    jest.mocked(impactAsync).mockImplementationOnce(() => {
      order.push('haptic');

      return Promise.resolve();
    });
    render(createComponent(target(() => order.push('press'))));
    fireEvent.press(screen.getByTestId('target'));

    expect(order).toEqual(['press', 'haptic']);
    expect(impactAsync).toHaveBeenCalledWith(ImpactFeedbackStyle.Light);
  });

  it('handles the press on a device that rejects the haptic', async () => {
    const onPress = jest.fn();

    jest
      .mocked(impactAsync)
      .mockRejectedValueOnce(new Error('No haptic engine'));
    render(createComponent(target(onPress)));
    fireEvent.press(screen.getByTestId('target'));
    // Lets the rejection settle inside the test.
    await act(async () => {});

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('stays silent without hapticFeedback', () => {
    render(createComponent(<Button onPress={jest.fn()} text="Save" />));
    fireEvent.press(screen.getByText('Save'));

    expect(impactAsync).not.toHaveBeenCalled();
  });
});
