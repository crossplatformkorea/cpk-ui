import React, {act, useState, type ReactElement} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import type {RenderAPI} from '@testing-library/react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {
  createComponent,
  createTestProps,
  renderedContent,
} from '../../../../test/testUtils';
import {Accordion, type AccordionProps} from './Accordion';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: jest.fn(() => false),
}));

describe('[Accordion] controlled custom header', () => {
  const datum = [{title: 'Meal', items: ['Edit']}];
  it('keeps independent controls and only changes disclosure through the owner', () => {
    const changed = jest.fn();
    const edited = jest.fn();
    const header = ({
      expanded,
      toggle,
    }: {
      expanded: boolean;
      toggle: () => void;
    }) => (
      <View>
        <Pressable onPress={edited} testID="edit">
          <Text>Edit icon</Text>
        </Pressable>
        <Pressable
          accessibilityState={{expanded}}
          onPress={toggle}
          testID="more"
        >
          <Text>More</Text>
        </Pressable>
      </View>
    );
    const screen = render(
      createComponent(
        <Accordion
          data={datum}
          expandedIndexes={[]}
          onExpandedChange={changed}
          renderHeader={header}
        />,
      ),
    );
    fireEvent.press(screen.getByTestId('edit'));
    expect(edited).toHaveBeenCalledTimes(1);
    expect(changed).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId('more'));
    expect(changed).toHaveBeenLastCalledWith(0, true);
    expect(
      screen.getByTestId('body-0', {includeHiddenElements: true}).props
        .pointerEvents,
    ).toBe('none');
    screen.rerender(
      createComponent(
        <Accordion
          data={datum}
          expandedIndexes={[0]}
          onExpandedChange={changed}
          renderHeader={header}
        />,
      ),
    );
    expect(screen.getAllByText('Edit')).toHaveLength(1);
    fireEvent.press(screen.getByTestId('more'));
    expect(changed).toHaveBeenLastCalledWith(0, false);
    screen.rerender(
      createComponent(
        <Accordion
          data={datum}
          expandedIndexes={[]}
          onExpandedChange={changed}
          renderHeader={header}
        />,
      ),
    );
    expect(screen.queryByText('Edit')).toBeNull();
    expect(
      screen.queryByText('Edit', {includeHiddenElements: true}),
    ).toBeNull();
  });
  it('disables motion for the system preference and explicit opt-out', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const screen = render(createComponent(<Accordion data={datum} />));
    const body = screen.getByTestId('body-0', {includeHiddenElements: true});
    expect(StyleSheet.flatten(body.props.style).transitionDuration).toBe(0);
    jest.mocked(useReducedMotion).mockReturnValue(false);
    screen.rerender(
      createComponent(<Accordion data={datum} shouldAnimate={false} />),
    );
    expect(
      StyleSheet.flatten(
        screen.getByTestId('body-0', {includeHiddenElements: true}).props.style,
      ).transitionDuration,
    ).toBe(0);
  });
});

let props: AccordionProps & ReturnType<typeof createTestProps>;
let component: ReactElement;
let testingLib: RenderAPI;

const data: AccordionProps['data'] = [
  {
    title: 'title1',
    items: ['body1', 'body2', 'body3'],
  },
  {
    title: 'title2',
    items: ['body1', 'body2', 'body3'],
  },
  {
    title: 'title3',
    items: ['body1', 'body2', 'body3'],
  },
];

describe('[Accordion] render test', () => {
  it('should render without crashing', () => {
    props = createTestProps({
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);

    testingLib = render(component);

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render collapsed when collapseOnStart props is true (deprecated)', () => {
    props = createTestProps({
      collapseOnStart: true,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render all expanded when expandAllOnStart is true', () => {
    props = createTestProps({
      expandAllOnStart: true,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render first item expanded when defaultExpandedIndexes is [0]', () => {
    props = createTestProps({
      defaultExpandedIndexes: [0],
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render multiple items expanded when defaultExpandedIndexes is [0, 2]', () => {
    props = createTestProps({
      defaultExpandedIndexes: [0, 2],
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should prioritize defaultExpandedIndexes over expandAllOnStart', () => {
    props = createTestProps({
      defaultExpandedIndexes: [0],
      expandAllOnStart: true,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should prioritize expandAllOnStart over collapseOnStart (deprecated)', () => {
    props = createTestProps({
      expandAllOnStart: false,
      collapseOnStart: false,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should operate animation when shouldAnimate props is true', () => {
    props = createTestProps({
      shouldAnimate: true,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);

    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });

  it('should adjust duration of animation depends on animDuration props value', () => {
    props = createTestProps({
      animDuration: 500,
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();

    expect(renderedContent(json)).toBeTruthy();
  });
});

describe('[Accordion] event test', () => {
  beforeEach(() => {
    props = createTestProps({
      data: data,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);
  });

  it('keeps one body tree and lets native layout determine expanded height', () => {
    const {getByTestId} = testingLib;
    const body = getByTestId('body-0', {includeHiddenElements: true});
    expect(StyleSheet.flatten(body.props.style).height).toBe(0);
    expect(
      testingLib.queryByTestId('measure-body-0', {includeHiddenElements: true}),
    ).toBeNull();
    fireEvent.press(getByTestId('title-0'));
    expect(
      StyleSheet.flatten(getByTestId('body-0').props.style).height,
    ).toBeUndefined();
  });

  it('should trigger press event when clicking title', () => {
    expect(
      testingLib.getByTestId('body-0', {includeHiddenElements: true}).props
        .accessibilityElementsHidden,
    ).toBe(true);
    expect(
      testingLib.getByTestId('body-0', {includeHiddenElements: true}).props[
        'aria-hidden'
      ],
    ).toBe(true);

    fireEvent.press(testingLib.getByTestId('title-0'));

    expect(
      testingLib.getByTestId('body-0').props.accessibilityState.expanded,
    ).toBeTruthy();
    expect(
      testingLib.getByTestId('body-0').props.accessibilityElementsHidden,
    ).toBe(false);
    expect(testingLib.getByTestId('body-0').props['aria-hidden']).toBe(false);
  });
});

describe('[Accordion] rows', () => {
  const rows = [{title: 'Meal', items: ['Edit']}];

  it('tells assistive technology that a row can be pressed', () => {
    const onPressItem = jest.fn();
    const screen = render(
      createComponent(
        <Accordion data={rows} expandAllOnStart onPressItem={onPressItem} />,
      ),
    );

    fireEvent.press(screen.getByRole('button', {name: 'Edit'}));

    expect(onPressItem).toHaveBeenCalledWith('Meal', 'Edit');
  });

  it('has no button for a row that does nothing', () => {
    const screen = render(
      createComponent(<Accordion data={rows} expandAllOnStart />),
    );

    expect(screen.getByText('Edit')).toBeTruthy();
    expect(screen.queryByRole('button', {name: 'Edit'})).toBeNull();
  });
});

describe('[Accordion] sizes', () => {
  it('should render with small size', () => {
    props = createTestProps({
      data: data,
      size: 'small',
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render with medium size', () => {
    props = createTestProps({
      data: data,
      size: 'medium',
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render with large size', () => {
    props = createTestProps({
      data: data,
      size: 'large',
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render with custom numeric size', () => {
    props = createTestProps({
      data: data,
      size: 20,
      renderTitle: (title: string) => <Text>{title}</Text>,
      renderItem: (item: string) => <Text>{item}</Text>,
    });

    component = createComponent(<Accordion {...props} />);
    testingLib = render(component);

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });
});

describe('[Accordion] start state', () => {
  const hidden = {includeHiddenElements: true};
  const open = (screen: RenderAPI, index: number): boolean =>
    screen.getByTestId(`title-${index}`).props.accessibilityState.expanded;

  it('opens nothing for an explicit empty defaultExpandedIndexes', () => {
    const screen = render(
      createComponent(
        <Accordion data={data} defaultExpandedIndexes={[]} expandAllOnStart />,
      ),
    );

    expect([0, 1, 2].map((index) => open(screen, index))).toEqual([
      false,
      false,
      false,
    ]);
    expect(screen.queryByText('body1', hidden)).toBeNull();
  });

  it('lets an empty defaultExpandedIndexes win over collapseOnStart', () => {
    const screen = render(
      createComponent(
        <Accordion
          collapseOnStart={false}
          data={data}
          defaultExpandedIndexes={[]}
        />,
      ),
    );

    expect(open(screen, 0)).toBe(false);
  });

  it('still falls through to expandAllOnStart without a list', () => {
    const screen = render(
      createComponent(<Accordion data={data} expandAllOnStart />),
    );

    expect([0, 1, 2].map((index) => open(screen, index))).toEqual([
      true,
      true,
      true,
    ]);
  });
});

describe('[Accordion] labels', () => {
  const mixed: AccordionProps<string | number, string>['data'] = [
    {title: 7, items: ['body1']},
    {title: 'Named', items: ['body2']},
  ];

  it('keeps the English defaults', () => {
    const screen = render(createComponent(<Accordion data={mixed} />));
    const title = screen.getByTestId('title-0');

    expect(title).toHaveProp('accessibilityLabel', 'Accordion section');
    expect(title).toHaveProp('accessibilityHint', 'Double tap to expand');
    fireEvent.press(title);
    expect(screen.getByTestId('title-0')).toHaveProp(
      'accessibilityHint',
      'Double tap to collapse',
    );
  });

  it('reads the labels the application passes', () => {
    const screen = render(
      createComponent(
        <Accordion
          data={mixed}
          labels={{
            section: 'Abschnitt',
            expandHint: 'Zum Öffnen doppeltippen',
            collapseHint: 'Zum Schließen doppeltippen',
          }}
        />,
      ),
    );
    const title = screen.getByTestId('title-0');

    expect(title).toHaveProp('accessibilityLabel', 'Abschnitt');
    expect(title).toHaveProp('accessibilityHint', 'Zum Öffnen doppeltippen');
    // A string title still names its own row.
    expect(screen.getByTestId('title-1')).toHaveProp(
      'accessibilityLabel',
      'Named',
    );
    fireEvent.press(title);
    expect(screen.getByTestId('title-0')).toHaveProp(
      'accessibilityHint',
      'Zum Schließen doppeltippen',
    );
  });

  it('keeps the default of a field that is left out', () => {
    const screen = render(
      createComponent(
        <Accordion data={mixed} labels={{expandHint: 'Open it'}} />,
      ),
    );

    expect(screen.getByTestId('title-0')).toHaveProp(
      'accessibilityLabel',
      'Accordion section',
    );
    expect(screen.getByTestId('title-0')).toHaveProp(
      'accessibilityHint',
      'Open it',
    );
  });
});

describe('[Accordion] memoized sections', () => {
  // Stable references, as a screen that cares about renders passes them.
  const renderTitle = jest.fn((title: string) => <Text>{title}</Text>);
  const stableStyles = {titleText: {fontWeight: '700' as const}};
  let renderParent: () => void = () => undefined;
  let setSize: (size: 'small' | 'large') => void = () => undefined;

  function Parent(): ReactElement {
    const [, setTick] = useState(0);
    const [size, setSizeState] = useState<'small' | 'large'>('small');
    renderParent = () => setTick((tick) => tick + 1);
    setSize = setSizeState;

    return (
      <Accordion
        data={data}
        renderTitle={renderTitle}
        size={size}
        styles={stableStyles}
      />
    );
  }

  it('does not render the sections again when the parent renders with the same props', () => {
    render(createComponent(<Parent />));
    expect(renderTitle).toHaveBeenCalledTimes(data.length);

    act(() => renderParent());
    act(() => renderParent());

    expect(renderTitle).toHaveBeenCalledTimes(data.length);
  });

  it('renders the sections again when a prop changes', () => {
    render(createComponent(<Parent />));
    expect(renderTitle).toHaveBeenCalledTimes(data.length);

    act(() => setSize('large'));

    expect(renderTitle).toHaveBeenCalledTimes(data.length * 2);
  });
});

describe('[Accordion] testID', () => {
  it('identifies the outer view, and leaves the ids of the sections alone', () => {
    const screen = render(
      createComponent(<Accordion data={data} testID="faq" />),
    );

    expect(screen.getAllByTestId('faq')).toHaveLength(1);
    expect(screen.getByTestId('title-0')).toBeTruthy();
  });
});
