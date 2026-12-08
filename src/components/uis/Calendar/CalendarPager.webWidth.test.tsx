import * as React from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import {fireEvent, render, screen} from '@testing-library/react-native';

// The pager of the web build. It lays its pages out in a scroll view, which
// is what reports the width.
import {CalendarPager} from './CalendarPager.web';

const layout = (width: number): void => {
  fireEvent(screen.UNSAFE_getByType(ScrollView), 'layout', {
    nativeEvent: {layout: {x: 0, y: 0, width, height: 300}},
  });
};

const renderPager = (onWidth?: (width: number) => void): void => {
  render(
    <CalendarPager
      activeRow={{value: 0}}
      collapse={{value: 0}}
      onCommit={jest.fn()}
      onWidth={onWidth}
      reduceMotion={false}
      rowCount={6}
      rowHeight={50}
      slots={[{key: '2026-08', offset: 0, node: <Text>August</Text>}]}
      swipeEnabled={false}
      testID="pager"
    />,
  );
};

describe('[Calendar] the pager on the web', () => {
  it('reports its width each time it is laid out', () => {
    const onWidth = jest.fn();

    renderPager(onWidth);
    layout(280);
    layout(280);
    layout(0);

    // A width of nothing is a pager that is not laid out yet.
    expect(onWidth.mock.calls).toEqual([[280], [280]]);
  });

  it('makes each page as wide as itself', () => {
    renderPager();
    layout(280);

    // The view around the animated page.
    let page = screen.getByText('August').parent;

    while (page && StyleSheet.flatten(page.props.style)?.width === undefined) {
      page = page.parent;
    }

    expect(StyleSheet.flatten(page?.props.style)).toMatchObject({width: 280});
  });
});
