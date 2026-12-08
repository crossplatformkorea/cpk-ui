/**
 * Render performance scenarios
 *
 * Each scenario is one screen-sized tree of a main component. `mount` returns
 * the tree. `update` changes it once after the mount: a rerender with one
 * changed prop, or a theme change.
 *
 * The components come from src/index.tsx, the way an application imports the
 * package. perf/render.perf.tsx measures the scenarios.
 *
 * A scenario is compared with the scenario of the same name on the base
 * branch. Give a scenario a new name when its tree or its update changes, so
 * that the old and the new tree are not compared with each other.
 */

import type {ReactElement} from 'react';
import {View} from 'react-native';

import {
  Accordion,
  Button,
  Calendar,
  Checkbox,
  Chip,
  EditText,
  IconButton,
  SegmentedControl,
  Select,
  Tabs,
  Typography,
  type CalendarDateKey,
  type SegmentedControlItem,
  type SelectItem,
  type TabsItem,
} from '../src';

export type ScenarioHarness = {
  /** Renders `element` in place of the mounted tree. */
  rerender: (element: ReactElement) => void;
  /** Switches the theme provider between the light and the dark theme. */
  toggleTheme: () => void;
};

export type Scenario = {
  /** The key a result is compared by. */
  name: string;
  /** The tree the mount timing renders, inside the providers. */
  mount: () => ReactElement;
  /** The change the update timing makes to the mounted tree. */
  update: (harness: ScenarioHarness) => void;
};

// One identity for every render, as a `useCallback` handler has.
const onPress = (): void => {};
const onChangeText = (_text: string): void => {};
const onValueChange = (_value: string | number): void => {};
const onDateChange = (): void => {};

function list(
  count: number,
  item: (index: number) => ReactElement,
): ReactElement {
  return <View>{Array.from({length: count}, (_, index) => item(index))}</View>;
}

function buttons(disabled: boolean): ReactElement {
  return list(200, (index) => (
    <Button
      disabled={disabled}
      key={index}
      onPress={onPress}
      text={`Button ${index}`}
    />
  ));
}

function typography(suffix: string): ReactElement {
  return list(200, (index) => (
    <Typography.Body2 key={index}>
      Line {index} {suffix}
    </Typography.Body2>
  ));
}

function checkboxes(checked: boolean): ReactElement {
  return list(100, (index) => (
    <Checkbox
      checked={checked}
      key={index}
      onPress={onPress}
      text={`Option ${index}`}
    />
  ));
}

function editTexts(value: string): ReactElement {
  return list(100, (index) => (
    <EditText
      decoration="boxed"
      key={index}
      label={`Field ${index}`}
      onChangeText={onChangeText}
      placeholder="Placeholder"
      value={value}
    />
  ));
}

function iconButtons(disabled: boolean): ReactElement {
  return list(100, (index) => (
    <IconButton
      accessibilityLabel={`Like ${index}`}
      disabled={disabled}
      icon="Heart"
      key={index}
      onPress={onPress}
    />
  ));
}

function chips(selected: boolean): ReactElement {
  return list(200, (index) => (
    <Chip
      key={index}
      onPress={onPress}
      selected={selected}
      text={`Chip ${index}`}
    />
  ));
}

function calendar(value: CalendarDateKey): ReactElement {
  return (
    <Calendar
      defaultMonth="2026-03"
      onChange={onDateChange}
      today="2026-03-09"
      value={value}
    />
  );
}

const segments: SegmentedControlItem[] = [
  {value: 'day', text: 'Day'},
  {value: 'week', text: 'Week'},
  {value: 'month', text: 'Month'},
  {value: 'year', text: 'Year'},
];

function segmentedControls(selectedValue: string): ReactElement {
  return list(50, (index) => (
    <SegmentedControl
      key={index}
      onValueChange={onValueChange}
      selectedValue={selectedValue}
      values={segments}
    />
  ));
}

const tabItems: TabsItem[] = [
  {value: 'summary', text: 'Summary'},
  {value: 'comments', text: 'Comments'},
  {value: 'related', text: 'Related'},
  {value: 'history', text: 'History'},
  {value: 'settings', text: 'Settings'},
];

function tabs(selectedValue: string): ReactElement {
  return list(50, (index) => (
    <Tabs
      accessibilityLabel={`Sections ${index}`}
      key={index}
      onValueChange={onValueChange}
      selectedValue={selectedValue}
      values={tabItems}
    />
  ));
}

const sections = Array.from({length: 30}, (_, index) => ({
  title: `Section ${index}`,
  items: ['First row', 'Second row', 'Third row'],
}));

const noSectionOpen: readonly number[] = [];
const firstSectionOpen: readonly number[] = [0];

function accordion(expandedIndexes: readonly number[]): ReactElement {
  return <Accordion data={sections} expandedIndexes={expandedIndexes} />;
}

const countries: SelectItem[] = [
  {value: 'kr', text: 'South Korea'},
  {value: 'jp', text: 'Japan'},
  {value: 'us', text: 'United States'},
  {value: 'de', text: 'Germany'},
  {value: 'fr', text: 'France'},
];

function selects(selectedValue: string): ReactElement {
  return list(100, (index) => (
    <Select
      key={index}
      label={`Country ${index}`}
      onValueChange={onValueChange}
      placeholder="Choose a country"
      selectedValue={selectedValue}
      values={countries}
    />
  ));
}

export const scenarios: Scenario[] = [
  {
    name: 'Button x200',
    mount: () => buttons(false),
    update: ({rerender}) => rerender(buttons(true)),
  },
  {
    name: 'Button x200, theme change',
    mount: () => buttons(false),
    update: ({toggleTheme}) => toggleTheme(),
  },
  {
    name: 'Button x200, same props',
    mount: () => buttons(false),
    update: ({rerender}) => rerender(buttons(false)),
  },
  {
    name: 'Typography x200',
    mount: () => typography('before'),
    update: ({rerender}) => rerender(typography('after')),
  },
  {
    name: 'Checkbox x100',
    mount: () => checkboxes(false),
    update: ({rerender}) => rerender(checkboxes(true)),
  },
  {
    name: 'EditText x100',
    mount: () => editTexts(''),
    update: ({rerender}) => rerender(editTexts('Text')),
  },
  {
    name: 'IconButton x100',
    mount: () => iconButtons(false),
    update: ({rerender}) => rerender(iconButtons(true)),
  },
  {
    name: 'Chip x200',
    mount: () => chips(false),
    update: ({rerender}) => rerender(chips(true)),
  },
  {
    name: 'Calendar month',
    mount: () => calendar('2026-03-12'),
    update: ({rerender}) => rerender(calendar('2026-03-18')),
  },
  {
    name: 'SegmentedControl x50',
    mount: () => segmentedControls('day'),
    update: ({rerender}) => rerender(segmentedControls('week')),
  },
  {
    name: 'Tabs x50',
    mount: () => tabs('summary'),
    update: ({rerender}) => rerender(tabs('comments')),
  },
  {
    name: 'Accordion, 30 sections',
    mount: () => accordion(noSectionOpen),
    update: ({rerender}) => rerender(accordion(firstSectionOpen)),
  },
  {
    name: 'Select x100',
    mount: () => selects('kr'),
    update: ({rerender}) => rerender(selects('jp')),
  },
];
