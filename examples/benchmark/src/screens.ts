import {StyleSheet} from 'react-native';
import type {ComponentType, ReactNode} from 'react';

/** What every implementation exports as its default. */
export type Implementation = {
  /** The name of the file. The benchmark script checks it against the build. */
  name: string;
  /** False when the library has no light and dark themes to switch. */
  themes: boolean;
  /** The library's provider, set up as its documentation says. */
  Provider: ComponentType<{children: ReactNode}>;
  /** Returns the library's own way to switch between light and dark. */
  useSetDark: () => (dark: boolean) => void;
  /** 500 rows, each a text label and a button. */
  List: ComponentType;
  /** 30 text fields, 10 checkboxes, 10 switches and a submit button. */
  Form: ComponentType;
  /** A counter label that shows `tick`, and 500 buttons that never change. */
  Update: ComponentType<{tick: number}>;
};

function labels(count: number, prefix: string): string[] {
  return Array.from({length: count}, (_, index) => `${prefix} ${index + 1}`);
}

export const LIST_ROWS = labels(500, 'Row');
export const FORM_FIELDS = labels(30, 'Field');
export const FORM_CHECKBOXES = labels(10, 'Option');
export const FORM_SWITCHES = labels(10, 'Setting');
export const UPDATE_BUTTONS = labels(500, 'Button');

/** One handler for every button, so a memoized button can skip a re-render. */
export function noop(): void {}

/** The layout around the components, the same views in every implementation. */
export const layout = StyleSheet.create({
  screen: {padding: 16},
  row: {flexDirection: 'row', alignItems: 'center', marginBottom: 4},
  rowLabel: {flex: 1},
  field: {marginBottom: 8},
  grid: {flexDirection: 'row', flexWrap: 'wrap'},
  cell: {width: 160, margin: 2},
});
