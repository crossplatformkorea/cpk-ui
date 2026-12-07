import React, {type ReactElement} from 'react';
import {Text} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {createComponent} from '../../../../test/testUtils';
import {SwitchToggle, type SwitchToggleSizeType} from './SwitchToggle';

let testingLib: RenderAPI;

describe('[SwitchToggle]', () => {
  const handlePress = jest.fn();

  beforeEach(() => {
    handlePress.mockClear();
  });

  it('handles press event', async () => {
    testingLib = render(
      createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
    );

    const {getByRole} = testingLib;
    fireEvent.press(await waitFor(() => getByRole('switch')));
    expect(handlePress).toHaveBeenCalled();
  });

  const getSwitchToggle = ({
    isOn,
    size,
  }: {
    isOn: boolean;
    size?: SwitchToggleSizeType;
  }): ReactElement =>
    createComponent(
      <SwitchToggle
        isOn={isOn}
        size={size}
        offElement={<Text>off</Text>}
        onElement={<Text>on</Text>}
        onPress={handlePress}
        style={{padding: 6}}
        styles={{
          container: {paddingLeft: 6, paddingRight: 5},
          onElementContainer: {padding: 4},
          offElementContainer: {padding: 3},
          circle: {padding: 2},
          button: {padding: 1},
          circleColorOff: 'red',
          circleColorOn: 'blue',
          backgroundColorOn: 'green',
          backgroundColorOff: 'grey',
        }}
      />,
    );

  describe('when switch toggle is on', () => {
    it('renders as on state', async () => {
      testingLib = render(createComponent(getSwitchToggle({isOn: true})));

      // Query the switch itself: the test root renders even when it does not.
      const switchElement = await waitFor(() => testingLib.getByRole('switch'));
      expect(switchElement.props.accessibilityState).toEqual({checked: true});
      expect(testingLib.getByText('on')).toBeTruthy();
    });
  });

  describe('when switch toggle is off', () => {
    it('renders as off state', () => {
      const component = createComponent(getSwitchToggle({isOn: false}));
      testingLib = render(component);

      expect(testingLib.getByRole('switch').props.accessibilityState).toEqual({
        checked: false,
      });
      expect(testingLib.getByText('off')).toBeTruthy();
    });
  });

  describe('sizes', () => {
    it.each<[string, SwitchToggleSizeType]>([
      ['small', 'small'],
      ['medium', 'medium'],
      ['large', 'large'],
      ['custom numeric', 28],
    ])('renders the switch with %s size', (_name, size) => {
      testingLib = render(
        createComponent(getSwitchToggle({isOn: false, size})),
      );

      // getByRole throws when no switch rendered.
      expect(testingLib.getByRole('switch')).toBeTruthy();
    });
  });

  describe('accessibility', () => {
    it('should have accessibilityRole="switch"', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
      );

      const switchElement = testingLib.getByRole('switch');
      expect(switchElement).toBeTruthy();
    });

    it('should have accessibilityState with checked=true when isOn', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={true} onPress={handlePress} />),
      );

      const json = testingLib.getByRole('switch');
      expect((json as any).props.accessibilityState).toEqual({checked: true});
    });

    it('should have accessibilityState with checked=false when not isOn', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
      );

      const json = testingLib.getByRole('switch');
      expect((json as any).props.accessibilityState).toEqual({checked: false});
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle
            isOn={false}
            onPress={handlePress}
            accessibilityLabel="Toggle dark mode"
          />,
        ),
      );

      const json = testingLib.getByRole('switch');
      expect((json as any).props.accessibilityLabel).toBe('Toggle dark mode');
    });
  });
});
