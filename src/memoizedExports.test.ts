import * as cpk from './index';
import {AccordionItem} from './components/uis/Accordion/AccordionItem';

const MEMO = Symbol.for('react.memo');

// The components that are rendered many times on a screen, or that sit below
// a parent that renders often. Each skips a render when its props are the
// same, which only holds for the export an application imports.
const MEMOIZED = [
  'Accordion',
  'Button',
  'Calendar',
  'Checkbox',
  'CustomPressable',
  'EditText',
  'Hr',
  'IconButton',
  'LoadingIndicator',
  'RadioButton',
  'RadioGroup',
  'Rating',
  'SegmentedControl',
  'StatusBarBrightness',
  'SwitchToggle',
  'TimePicker',
] as const;

// The ones whose inner function has another name than the export.
const NAMED = [
  'Accordion',
  'Button',
  'Checkbox',
  'CustomPressable',
  'EditText',
  'IconButton',
  'LoadingIndicator',
  'RadioButton',
  'Rating',
  'StatusBarBrightness',
  'SwitchToggle',
] as const;

/** The name React DevTools and a component stack show for a memoized component. */
function shownName(component: unknown): string | undefined {
  if (
    typeof component !== 'object' ||
    component === null ||
    !('type' in component)
  ) {
    return undefined;
  }

  const {type} = component;

  return (typeof type === 'function' || typeof type === 'object') &&
    type !== null &&
    'displayName' in type &&
    typeof type.displayName === 'string'
    ? type.displayName
    : undefined;
}

describe('memoized exports', () => {
  it.each(MEMOIZED)('%s is memoized in the package entry', (name) => {
    expect(cpk[name]).toMatchObject({$$typeof: MEMO});
  });

  it.each(NAMED)('%s is shown under its own name', (name) => {
    expect(shownName(cpk[name])).toBe(name);
  });

  it('memoizes the rows of an accordion', () => {
    expect(AccordionItem).toMatchObject({$$typeof: MEMO});
    expect(shownName(AccordionItem)).toBe('AccordionItem');
  });
});
