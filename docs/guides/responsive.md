# Responsive layout

cpk-ui is responsive by default. The provider watches the size of the window
and reports its size class, the same way on a phone, a tablet, a desktop
browser and a split-screen window. Components and your own screens read the
same flags, so one layout rule works everywhere.

## The flags

```tsx
import {useCPK} from 'cpk-ui';

function Dashboard() {
  const {media} = useCPK();

  return (
    <View style={{flexDirection: media.isTablet ? 'row' : 'column'}}>
      <Summary />
      <Activity />
    </View>
  );
}
```

`media` has four flags. With the default, mobile-first mode a flag turns on at
a width and stays on above it, so you write the phone layout first and add to
it:

| Flag         | True when                                    |
| ------------ | -------------------------------------------- |
| `isMobile`   | Always: the phone layout is the base         |
| `isTablet`   | The window is 767 points wide or more        |
| `isDesktop`  | The window is 992 points wide or more        |
| `isPortrait` | The window is at least as tall as it is wide |

`isPortrait` follows the window, not the device, so it is right in a
split-screen window and in a browser.

## Mobile-first or desktop-first

An app designed from the large screen down can turn the rule around:

```tsx
<CpkProvider themeConfig={{responsiveDesignMode: 'desktop-first'}}>
```

| Flag        | Mobile-first (default) | Desktop-first            |
| ----------- | ---------------------- | ------------------------ |
| `isMobile`  | Always                 | 767 points wide or less  |
| `isTablet`  | 767 or more            | More than 767, up to 992 |
| `isDesktop` | 992 or more            | Always                   |

## In styled components

The same flags are on the theme, so a kstyled template can use them without a
hook:

```tsx
import {styled} from 'kstyled';

const Columns = styled.View`
  flex-direction: ${({theme}) => (theme.isTablet ? 'row' : 'column')};
  padding: ${({theme}) => (theme.isDesktop ? '32px' : '16px')};
`;
```

## Components

A component fills the width its parent gives it, so most need nothing. Where a
component has a layout of its own, choose it from the flags:

```tsx
const {media} = useCPK();

<Calendar
  monthsToShow={media.isTablet ? 2 : 1}
  size={media.isTablet ? 'expanded' : 'regular'}
/>

<Tabs
  layout={media.isTablet ? 'fixed' : 'scrollable'}
  onValueChange={setSection}
  selectedValue={section}
  values={sections}
/>
```

## What it costs

`media` and the theme keep their identity until a flag changes. Dragging a
browser window from 800 to 900 points wide re-renders nothing; crossing 992
re-renders the components that read the theme, once.

## Check a layout

On this site, the viewport menu in the toolbar shows any page at 320, 390, 768
and 1440 points wide.
