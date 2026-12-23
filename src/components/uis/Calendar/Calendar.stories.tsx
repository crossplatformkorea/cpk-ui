import {useMemo, useState, type ComponentProps, type ReactElement} from 'react';
import {ScrollView, View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryGrid,
  StoryHeader,
  StorySection,
  StorySpecimen,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';
import {ThemeProvider, type ThemeType} from '../../../providers/ThemeProvider';
import {Calendar} from './Calendar';
import BookingDatePicker from './Calendar.example';
import type {
  CalendarDateKey,
  CalendarMarkerMap,
  CalendarSizeType,
  CalendarViewMode,
} from './types';

/** Fixed so every story renders the same month regardless of when it is opened. */
const TODAY = new Date(2026, 7, 24, 12);

const LEDGER_MARKERS: CalendarMarkerMap = Object.freeze({
  '2026-08-03': Object.freeze({
    dots: Object.freeze([{key: 'expense'}]),
    badgeText: '-12,400',
    accessibilityHint: '2 entries, minus 12,400 won',
  }),
  '2026-08-11': Object.freeze({
    dots: Object.freeze([{key: 'income'}, {key: 'expense'}]),
    badgeText: '+80,000',
    accessibilityHint: '4 entries, plus 80,000 won',
  }),
  '2026-08-24': Object.freeze({
    dots: Object.freeze([{key: 'expense'}, {key: 'income'}, {key: 'other'}]),
    badgeText: '-42,000',
    accessibilityHint: '3 entries, minus 42,000 won',
  }),
  '2026-08-29': Object.freeze({
    dots: Object.freeze([{key: 'income'}]),
    accessibilityHint: '1 entry, plus 5,000 won',
  }),
});

const meta = {
  title: 'Inputs/Calendar',
  component: Calendar,
  parameters: {
    docs: {
      description: {
        component:
          'A month grid, or a single week row, for choosing one day and for showing what happens on each day. It sits inline on the screen: it has no field and no popup of its own, so put it in a BottomSheet when the date belongs to a form, and use TimePicker for the time of day. It selects one day, not a range. The selection and the visible page can each be controlled or left to the calendar, decorations arrive as a map keyed by `yyyy-MM-dd`, and all localized text comes from `Intl`, so the library ships no date dependency. Memoize `markers`, `styles` and `labels` in the caller: stable identities are what keep a selection change down to two cell renders.',
      },
      accessibility: [
        '- Each day is a button named by its full date with the weekday, written by `Intl` in the `locale` (or by `formatters.dayAccessibilityLabel`). The name of today ends with `labels.today`, and a marker adds its `accessibilityHint`. Dots and badges are not announced, so the hint has to say what they stand for.',
        '- A day reports `selected` and `disabled` in its accessibility state. On the web the selected day has `aria-pressed` and a disabled day `aria-disabled`.',
        '- A disabled day still takes a press, so that `onDisabledDayPress` can say why it is not available. It is never selected, by press or by keyboard.',
        '- The calendar is named by `accessibilityLabel`, or by the title of the page. The default title is a header. A page change is announced once: on iOS and Android the calendar announces `labels.pageAnnouncement`, and on the web the default title is a polite live region.',
        '- The previous and next buttons are named by `labels` (`previousMonth`, `nextMonth`, `previousWeek`, `nextWeek`) and are disabled on the pages that hold `minDate` and `maxDate`. A swipe, the keys and the ref methods stop on the same pages.',
        '- The row of weekday initials is hidden from assistive technology, because every day names its weekday. An empty cell left by `showOutsideDays={false}` is hidden too, and a week number is named `labels.weekNumber` and its number.',
        '- The pages before and after the visible one are hidden from assistive technology.',
        '- One day of the visible page is in the tab order: the day the keys last moved to, else the selected day, else today, else the first day of the month. The arrow keys move it by a day or a week, Home and End go to the start and the end of the week, Page Up and Page Down move a month (a week in week mode) and a year with Shift, and Enter or Space selects it. Moving past the edge turns the page. The left and right arrows are swapped in a right-to-left layout. The keys work on the web and, from React Native 0.88, with a hardware keyboard. On the web the day they reach also takes focus, also when a controlled `month` brings its page in a later render; on native they move the tab stop only.',
        '- A day is as tall as its row and one seventh of the calendar wide: 50 points tall at `regular`, 64 at `expanded` and 40 at `compact`. The previous and next arrows are drawn about 28 points wide at `regular`, and each takes touches in a 44 point square centered on it. The square fits the height of the header at the three presets and reaches about 8 points past the side of the calendar, so a parent that clips its overflow cuts that part off.',
        '- Text follows the system font size up to `maxFontSizeMultiplier` and the rows grow with it. Above a font scale of 1.3 the badge captions are hidden, and above 1.5 a day shows one dot.',
        '- With reduced motion on, the switch between month and week has no transition, the selection pop does not play, and on iOS and Android a swipe settles without the spring.',
        '- `labels` are English unless you pass localized ones. With `renderHeader` the default title, its header role and its live region on the web are not drawn, so the custom header needs its own.',
      ].join('\n'),
    },
  },
  args: {
    today: TODAY,
    defaultMonth: '2026-08',
    weekStart: 0,
    locale: 'en-US',
    size: 'regular',
    fixedWeeks: true,
    showWeekNumbers: false,
    showOutsideDays: true,
    showDots: true,
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['compact', 'regular', 'expanded', 64],
      description: 'Preset row height or a custom numeric cell edge',
    },
    weekStart: {
      control: 'select',
      options: [0, 1, 6],
      description: 'First column of the grid. Defaults to the locale region',
    },
    locale: {
      control: 'select',
      options: ['en-US', 'ko', 'ja', 'de-DE', 'ar-EG'],
      description: 'BCP-47 tag used for every localized string',
    },
    fixedWeeks: {
      control: 'boolean',
      description: 'Always render six rows so the height never changes',
    },
    showWeekNumbers: {
      control: 'boolean',
      description: 'Adds a leading week number column',
    },
    showOutsideDays: {
      control: 'boolean',
      description: 'Render or blank out days from the neighbouring months',
    },
    showDots: {
      control: 'boolean',
      description: 'Render the marker dots under the day number',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof Calendar>;

export default meta;

type Story = StoryObj<typeof meta>;

function ControlledCalendar(
  props: ComponentProps<typeof Calendar>,
): ReactElement {
  const [selected, setSelected] = useState<CalendarDateKey | null>(
    '2026-08-24',
  );
  const [month, setMonth] = useState('2026-08');

  return (
    <StoryStack>
      <Calendar
        {...props}
        month={month}
        onChange={(_date, key) => setSelected(key)}
        onMonthChange={(_first, key) => setMonth(String(key).slice(0, 7))}
        value={selected}
      />
      <StoryText>
        Selected {selected ?? 'nothing'} in {month}
      </StoryText>
    </StoryStack>
  );
}

/** Forces one theme for its subtree so both palettes can be compared at once. */
function ThemedSpecimen({
  label,
  themeType,
}: {
  label: string;
  themeType: ThemeType;
}): ReactElement {
  return (
    <ThemeProvider initialThemeType={themeType}>
      <StorySpecimen label={label} value={themeType}>
        <View style={{width: '100%'}}>
          <Calendar
            defaultMonth="2026-08"
            defaultValue="2026-08-24"
            markers={LEDGER_MARKERS}
            paging="none"
            size="compact"
            today={TODAY}
          />
        </View>
      </StorySpecimen>
    </ThemeProvider>
  );
}

/**
 * A check-in date kept in state. `minDate` dims the days before today and
 * stops them from being chosen.
 */
export const Usage: Story = {
  render: () => <BookingDatePicker />,
};

/**
 * Change a control to see the calendar respond. The selection is uncontrolled
 * here: `defaultValue` sets the first day and the calendar keeps it from then
 * on.
 */
export const Basic: Story = {
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Uncontrolled by default. Tap a day to move the selection, use the arrows or swipe to change month."
        title="Month grid"
      />
      <StorySection label="Selection">
        <Calendar {...args} defaultValue="2026-08-24" />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * `value` and `month` both live in the state of the application, so a store,
 * a link or another control can move the selection and the page.
 */
export const Controlled: Story = {
  args: {},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="The host owns both the selected day and the visible page, so the calendar can be driven from a store or a deep link."
        title="Controlled selection and page"
      />
      <StorySection label="State">
        <ControlledCalendar {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * Dots and a short caption under the days that have something on them. Each
 * marker also carries an `accessibilityHint`, because dots are not announced.
 */
export const WithMarkers: Story = {
  args: {},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Decorations arrive as a frozen map keyed by day. Dots carry no meaning on their own, so every marker also supplies an accessibility hint."
        title="Ledger decorations"
      />
      <StorySection label="Dots and badges">
        <Calendar
          {...args}
          defaultValue="2026-08-24"
          markers={LEDGER_MARKERS}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * One week row that pages seven days at a time, for a screen where the
 * content below the calendar needs the room.
 */
export const WeekMode: Story = {
  args: {},
  render: (args) => {
    const [mode, setMode] = useState<CalendarViewMode>('week');

    return (
      <StoryCanvas>
        <StoryHeader
          description="Week mode renders the same cells clipped to one row and pages seven days at a time."
          title="Single week"
        />
        <StorySection label="Mode">
          <Calendar
            {...args}
            defaultMonth="2026-08-24"
            defaultValue="2026-08-24"
            markers={LEDGER_MARKERS}
            mode={mode}
            onModeChange={setMode}
          />
        </StorySection>
      </StoryCanvas>
    );
  },
};

/**
 * Days before `minDate`, after `maxDate` and in `disabledDates` are dimmed and
 * cannot be selected. The arrows are disabled at the two boundaries, and a
 * swipe and the keys stop there too.
 */
export const DisabledRanges: Story = {
  args: {},
  render: (args) => {
    const disabledDates = useMemo(
      () => ['2026-08-12', '2026-08-13', '2026-08-19'],
      [],
    );

    return (
      <StoryCanvas>
        <StoryHeader
          description="Precedence runs marker.disabled, then disabledDates, then the min and max range, then the predicate. Navigation buttons disable themselves at the boundary, and a swipe stops there."
          title="Blocked days"
        />
        <StorySection label="Constraints">
          <Calendar
            {...args}
            defaultValue="2026-08-24"
            disabledDates={disabledDates}
            maxDate="2026-08-31"
            minDate="2026-08-05"
          />
        </StorySection>
      </StoryCanvas>
    );
  },
};

/**
 * The same calendar under the light and the dark theme. Every color comes
 * from a theme token unless `colors` replaces it.
 */
export const Themes: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Every surface, ring, dot and label resolves from theme tokens, so the same grid reads correctly in both palettes without a single hard coded colour. A caller supplied selected colour picks its own readable label by relative luminance."
        title="Light and dark"
      />
      <StoryGrid>
        <ThemedSpecimen label="Light palette" themeType="light" />
        <ThemedSpecimen label="Dark palette" themeType="dark" />
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * `locale` sets the month title, the weekday initials, the digits and the
 * spoken day labels, here in English, Korean, Japanese and Arabic.
 */
export const Localized: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Month titles, weekday initials, day numbers and the full spoken label all come from Intl, including non Latin numbering systems."
        title="Locales"
      />
      <StorySection
        description="Korean renders the month title as 2026년 8월 and the weekday row as 일 월 화 수 목 금 토, with the week still starting on Sunday. Day cells show the number alone."
        label="ko"
      >
        <Calendar
          defaultMonth="2026-08"
          defaultValue="2026-08-24"
          locale="ko"
          markers={LEDGER_MARKERS}
          today={TODAY}
        />
      </StorySection>
      <StoryGrid>
        {(['en-US', 'ko', 'ja', 'ar-EG'] as const).map((locale) => (
          <StorySpecimen key={locale} label={locale}>
            <View style={{width: '100%'}}>
              <Calendar
                defaultMonth="2026-08"
                locale={locale}
                paging="none"
                size="compact"
                today={TODAY}
              />
            </View>
          </StorySpecimen>
        ))}
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * The first column follows the region of the locale unless `weekStart` sets
 * it. Week numbers follow ISO 8601 when the week starts on Monday.
 */
export const WeekStart: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="The first column follows the locale region unless weekStart overrides it. A Monday first grid also switches week numbering to ISO 8601, which is what European calendars show."
        title="Sunday first and Monday first"
      />
      <StoryGrid>
        <StorySpecimen label="Sunday first" value="weekStart 0">
          <View style={{width: '100%'}}>
            <Calendar
              defaultMonth="2026-08"
              defaultValue="2026-08-24"
              locale="en-US"
              paging="none"
              showWeekNumbers
              size="compact"
              today={TODAY}
              weekStart={0}
            />
          </View>
        </StorySpecimen>
        <StorySpecimen label="Monday first" value="weekStart 1">
          <View style={{width: '100%'}}>
            <Calendar
              defaultMonth="2026-08"
              defaultValue="2026-08-24"
              locale="de-DE"
              paging="none"
              showWeekNumbers
              size="compact"
              today={TODAY}
              weekStart={1}
            />
          </View>
        </StorySpecimen>
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * The three size presets. `size` sets the height of a row; the seven columns
 * always share the available width.
 */
export const Sizes: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Row height comes from the size preset. Column width is always flexible, so a rotation or a split view resize re-renders no cell."
        title="Size scale"
      />
      <StoryGrid>
        {(['compact', 'regular', 'expanded'] as CalendarSizeType[]).map(
          (size) => (
            <StorySpecimen key={String(size)} label={String(size)}>
              <View style={{width: '100%'}}>
                <Calendar
                  defaultMonth="2026-08"
                  defaultValue="2026-08-24"
                  paging="none"
                  size={size}
                  today={TODAY}
                />
              </View>
            </StorySpecimen>
          ),
        )}
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * Two months side by side with `monthsToShow={2}` in a wide frame, and one
 * expanded month in a narrower one.
 */
export const TabletLayout: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Inside a tablet width frame the expanded preset gets room to breathe and two month grids share one page, so the pager steps two months at a time. Columns stay flexible, so a rotation or a split view resize re-renders no cell."
        title="Tablet frame"
      />
      <StorySection label="1024 pt frame">
        {/* At its real width: a narrower screen scrolls it sideways. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{width: 1024}}>
            <Calendar
              defaultMonth="2026-08"
              defaultValue="2026-08-24"
              markers={LEDGER_MARKERS}
              monthsToShow={2}
              size="expanded"
              today={TODAY}
            />
          </View>
        </ScrollView>
      </StorySection>
      <StorySection label="768 pt frame">
        {/* At its real width: a narrower screen scrolls it sideways. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{width: 768}}>
            <Calendar
              defaultMonth="2026-08"
              defaultValue="2026-08-24"
              markers={LEDGER_MARKERS}
              size="expanded"
              today={TODAY}
            />
          </View>
        </ScrollView>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * `renderDay` draws the content of every cell from the precomputed state of
 * the day, for a design that the style parts cannot reach.
 */
export const CustomRenderDay: Story = {
  args: {},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="renderDay receives everything precomputed, including the resolved palette and the cell edge, so a custom cell never formats a date itself."
        title="Custom cell"
      />
      <StorySection label="Render prop">
        <Calendar
          {...args}
          defaultValue="2026-08-24"
          markers={LEDGER_MARKERS}
          renderDay={({
            day,
            isSelected,
            isToday,
            marker,
            palette,
            cellSize,
          }) => (
            <View
              style={{
                width: cellSize * 0.8,
                height: cellSize * 0.8,
                borderRadius: 6,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isSelected
                  ? palette.selectedBackground
                  : marker
                    ? palette.underlay
                    : 'transparent',
                borderWidth: isToday ? 1 : 0,
                borderColor: palette.todayRing,
              }}
            >
              <StoryText
                color={isSelected ? palette.selectedText : palette.dayText}
              >
                {String(day.dayOfMonth)}
              </StoryText>
            </View>
          )}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/** Deliberate changed choices pop; month navigation and repeated choices stay still. */
export const SelectionMotion: Story = {
  args: {selectionAnimation: true},
};

/**
 * `selectionAnimation` at the edge of a month, where the same date is also
 * mounted on the neighboring page. Only the visible copy plays the pop.
 */
export const BoundarySelectionMotion: Story = {
  args: {
    selectionAnimation: true,
    fixedWeeks: true,
    defaultMonth: '2026-10',
    defaultValue: '2026-10-01',
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        title="Selection at month boundaries"
        description="Choose 2 or 31, then repeat. Only the visible page confirms a changed selection; preloaded neighbours remain quiet."
      />
      <Calendar {...args} />
    </StoryCanvas>
  ),
};

/**
 * With two months side by side, a date at the boundary shows in both grids.
 * Only the copy inside its own month plays the pop.
 */
export const TwoMonthBoundaryMotion: Story = {
  args: {
    selectionAnimation: true,
    monthsToShow: 2,
    paging: 'none',
    defaultMonth: '2026-10',
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        title="Boundary dates across two months"
        description="October 1 also appears dimmed in the September grid. Press either copy: only the October copy pops, because its month is on screen."
      />
      <Calendar {...args} />
    </StoryCanvas>
  ),
};

/**
 * Tall cells in a narrow calendar. The selection circle shrinks to the width
 * of the column, so the pop is not clipped.
 */
export const NarrowSelectionMotion: Story = {
  args: {selectionAnimation: true, size: 96, paging: 'none'},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        title="Large cells in narrow columns"
        description="Tall cells keep their height. The circular mark fits the actual column, including the top of its selection spring."
      />
      <View style={{width: 320, maxWidth: '100%'}}>
        <Calendar {...args} />
      </View>
    </StoryCanvas>
  ),
};
