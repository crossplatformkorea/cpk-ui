import React, {useState} from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
} from 'react-native';
import {action} from 'storybook/actions';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryHeader,
  StorySection,
} from '../../../../.storybook/story-ui';
import {PinchZoom} from './PinchZoom';
import FloorPlan from './PinchZoom.example';

const meta = {
  title: 'Media/PinchZoom',
  component: PinchZoom,
  parameters: {
    docs: {
      description: {
        component:
          'Lets the user pinch its children larger and drag the enlarged content with one finger. Use it for content with more detail than fits the frame, such as a photo, a map image or a diagram; it zooms any view, not only images. Give it a parent with a fixed size and `overflow: hidden`, because the content grows past its own bounds. At its starting scale it leaves one-finger swipes to the parent, so it can sit inside a pager or a scroll view. The gestures run on the UI thread, and the callbacks report the scale and position once a gesture ends. Do not pass a `transform` in `style`: it replaces the zoom transform. Wrap the component in a view for a transform of your own.',
      },
      accessibility: [
        '- Without `accessibilityLabel` the zoomed view has no role and no name of its own, and zoom answers touch gestures only. The children keep their roles, so label an image inside it as you would anywhere else.',
        '- With `accessibilityLabel` the zoomed view is one adjustable element with that name, a `slider` on the web. Its value is the scale as a percentage, such as "150%". The increment and decrement actions of a screen reader zoom in and out by 50% between `minScale` and `maxScale`.',
        '- A labeled view is read as one element, and its children are not read one by one. Say what they show in the label.',
        '- On the web a labeled view is in the tab order. The Up and Right arrow keys zoom in, Down and Left zoom out, Home goes to `minScale` and End to `maxScale`.',
        '- Pan answers touch gestures only. A zoom from an action or a key keeps the position and holds it inside the frame. For a reset or a pan without a gesture, add buttons that call `setValues` on the ref, as the usage example does.',
        '- At the starting scale a one-finger swipe is left to the parent, so a pager or a scroll view around the component keeps working. One-finger drags move the content only while it is zoomed in.',
        '- The spring that settles the content after a gesture follows the reduced-motion setting of the device: with it on, the content goes to its place at once.',
      ].join('\n'),
    },
  },
  argTypes: {
    fixOverflowAfterRelease: {
      control: 'boolean',
      description:
        'Spring the content to its resting scale and position when a gesture ends',
    },
  },
  args: {
    fixOverflowAfterRelease: true,
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof PinchZoom>;

export default meta;

type Story = StoryObj<typeof meta>;

const interactionArgs = {
  onScaleChanged: action('onScaleChanged'),
  onTranslateChanged: action('onTranslateChanged'),
  onRelease: action('onRelease'),
};

function useStageWidth(maxWidth: number) {
  const {width} = useWindowDimensions();
  return Math.min(maxWidth, Math.max(248, width - (width < 600 ? 64 : 180)));
}

function MediaPreview({
  accessibilityLabel,
  aspectRatio,
  source,
  ...pinchZoomProps
}: {
  accessibilityLabel: string;
  aspectRatio: number;
  source: ImageSourcePropType;
} & React.ComponentProps<typeof PinchZoom>) {
  const width = useStageWidth(680);
  const height = Math.round(width / aspectRatio);

  return (
    <View style={[styles.mediaFrame, {height, width}]}>
      <PinchZoom {...pinchZoomProps}>
        <Image
          accessibilityLabel={accessibilityLabel}
          accessible
          resizeMode="cover"
          source={source}
          style={{height, width}}
        />
      </PinchZoom>
    </View>
  );
}

function ArtifactPreview({
  framed = false,
  ...pinchZoomProps
}: {framed?: boolean} & React.ComponentProps<typeof PinchZoom>) {
  const size = Math.min(useStageWidth(360), 360);

  return (
    <View style={[styles.artifactFrame, {height: size, width: size}]}>
      <PinchZoom
        {...pinchZoomProps}
        style={framed ? styles.customPinchFrame : undefined}
      >
        <View style={[styles.artifact, {height: size, width: size}]}>
          <View style={styles.artifactMeta}>
            <Text style={styles.artifactEyebrow}>RELEASE ARTIFACT</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>READY</Text>
            </View>
          </View>
          <View style={styles.artifactBody}>
            <Text style={styles.artifactTitle}>cpk-ui</Text>
            <Text style={styles.artifactVersion}>0.7.0-rc.1</Text>
          </View>
          <Text style={styles.artifactFooter}>iOS · Android · Web</Text>
        </View>
      </PinchZoom>
    </View>
  );
}

/**
 * A plan that can be pinched larger, with buttons that zoom and reset
 * through the ref for people who cannot pinch. Its `accessibilityLabel`
 * lets a screen reader and the arrow keys zoom it too.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 480}}>
      <FloorPlan />
    </View>
  ),
};

/**
 * An image in a clipped frame, the most common use. Pinch to zoom, then drag
 * with one finger; the image stops at the edges of the frame.
 */
export const WithImage: Story = {
  args: {
    ...interactionArgs,
    fixOverflowAfterRelease: true,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="A clipped media stage keeps transformed content inside a predictable inspection area."
        title="Cross-platform preview"
      />
      <StorySection label="Application output">
        <MediaPreview
          {...args}
          accessibilityLabel="cpk-ui running across web, iOS, and Android"
          aspectRatio={16 / 9}
          source={require('../../../../.gh-assets/all-platforms.png')}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * The children are plain views and text, not an image. Any content can be
 * zoomed, and its own layout does not change.
 */
export const WithColorBox: Story = {
  args: {
    ...interactionArgs,
    fixOverflowAfterRelease: true,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Any React Native view can become transformable content without changing its internal layout."
        title="Release artifact"
      />
      <StorySection label="Generated package">
        <ArtifactPreview {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * `fixOverflowAfterRelease` is off: nothing springs the content to a
 * resting place when the fingers lift. The image still stops at the edges
 * of the frame while the fingers move, so the difference shows only with
 * `allowEmpty` or a `minScale` above 1. Use it when the screen around it
 * positions the content itself through the ref.
 */
export const WithoutBoundarySnap: Story = {
  args: {
    ...interactionArgs,
    fixOverflowAfterRelease: false,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="With fixOverflowAfterRelease off, nothing springs the content to a resting place when the fingers lift. The image still stops at the edges of the frame while the fingers move."
        title="No spring on release"
      />
      <StorySection label="Storybook integration">
        <MediaPreview
          {...args}
          accessibilityLabel="Expo application with the Storybook interface"
          aspectRatio={15 / 11}
          source={require('../../../../.gh-assets/expo-with-storybook-cli.png')}
        />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * A border and a radius passed in `style`. Any style except `transform` is
 * safe there, and the border zooms with the content.
 */
export const WithCustomStyle: Story = {
  args: {
    ...interactionArgs,
    fixOverflowAfterRelease: true,
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Container styling can establish a selected or focused state without supplying a transform."
        title="Styled viewport"
      />
      <StorySection label="Focused artifact">
        <ArtifactPreview {...args} framed />
      </StorySection>
    </StoryCanvas>
  ),
};

function PagingPreview(): React.ReactElement {
  const width = useStageWidth(680);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  return (
    <ScrollView
      // Focusable, so the pages can be scrolled from the keyboard on the web.
      tabIndex={0}
      horizontal
      pagingEnabled
      scrollEnabled={scrollEnabled}
      style={{height: 300, width}}
    >
      {['#D6F4EB', '#E4EDFF', '#FFF0D6'].map((backgroundColor, index) => (
        <View key={backgroundColor} style={{height: 300, width}}>
          <PinchZoom
            style={{flex: 1}}
            onInteractionStart={() => setScrollEnabled(false)}
            onScaleChanged={(scale) => setScrollEnabled(scale <= 1)}
          >
            <View
              style={{
                flex: 1,
                backgroundColor,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text>Page {index + 1} of 3</Text>
              <Text>Swipe at 1x; pinch to zoom and pan</Text>
            </View>
          </PinchZoom>
        </View>
      ))}
    </ScrollView>
  );
}

/**
 * Three zoomable pages in a horizontal pager. At the starting scale a swipe
 * turns the page; `onInteractionStart` and `onScaleChanged` lock the pager
 * while a page is zoomed.
 */
export const NativePaging: Story = {
  render: () => (
    <StoryCanvas>
      <StoryHeader
        title="Paging with zoom"
        description="At rest, one-finger swipes belong to the parent. Zoom to pan, then return to 1x and page again."
      />
      <StorySection label="Three bounded pages">
        <PagingPreview />
      </StorySection>
    </StoryCanvas>
  ),
};

const styles = StyleSheet.create({
  mediaFrame: {
    backgroundColor: '#EEF1F5',
    borderColor: '#CFD6E0',
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  artifactFrame: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  customPinchFrame: {
    borderColor: '#3D8BFF',
    borderRadius: 6,
    borderWidth: 3,
    overflow: 'hidden',
  },
  artifact: {
    backgroundColor: '#17191D',
    justifyContent: 'space-between',
    padding: 24,
  },
  artifactMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  artifactEyebrow: {
    color: '#9DA7B5',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: '#153D2C',
    borderColor: '#267A54',
    borderRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: {
    color: '#76D6A7',
    fontSize: 10,
    fontWeight: '700',
  },
  artifactBody: {
    gap: 6,
  },
  artifactTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
  },
  artifactVersion: {
    color: '#B7C0CC',
    fontSize: 17,
  },
  artifactFooter: {
    color: '#7F8A99',
    fontSize: 12,
  },
});
