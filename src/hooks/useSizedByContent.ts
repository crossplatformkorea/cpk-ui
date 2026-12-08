import {useCallback, useEffect, useRef, useState} from 'react';
import {useWindowDimensions, type ViewStyle} from 'react-native';

/** A label with less room than this, in points, shows no letter. */
const MIN_LABEL_WIDTH = 4;

// `flex: 0` first: while `flex` is above 0, React Native starts a view from
// nothing whatever its `flexBasis` says.
const SIZED_BY_CONTENT: ViewStyle = {
  flex: 0,
  flexBasis: 'auto',
  flexGrow: 1,
  flexShrink: 1,
};

/**
 * For a control whose parts share its width equally with `flex: 1`, which
 * starts every part from nothing. Where the control is only as wide as its
 * content, as in a parent that centers it, iOS and Android then leave a part
 * its padding and no room for its label.
 *
 * Call the function with the room each measured part has for its label. Once
 * one has none, the style is set: add it to every part, and each is as wide
 * as its content, which is what the web draws there.
 *
 * The choice holds until the window changes its width, which is when a
 * layout gets other constraints. The parts then share the width again and
 * are measured again. A parent that starts to stretch the control with the
 * window unchanged does not undo it; a new `key` does.
 */
export function useSizedByContent(): [
  style: ViewStyle | undefined,
  reportLabelRoom: (room: number) => void,
] {
  const [sizedByContent, setSizedByContent] = useState(false);
  // Whether the last part measured had no room. A layout is reported only
  // when it changes, so while this is set, sharing the width again could
  // leave the parts without room and without another report to say so.
  const lastHadNoRoom = useRef(false);
  // The height changes when a keyboard opens, which changes no width.
  const {width} = useWindowDimensions();

  useEffect(() => {
    if (!lastHadNoRoom.current) setSizedByContent(false);
  }, [width]);

  const reportLabelRoom = useCallback((room: number): void => {
    lastHadNoRoom.current = room < MIN_LABEL_WIDTH;

    if (lastHadNoRoom.current) setSizedByContent(true);
  }, []);

  return [sizedByContent ? SIZED_BY_CONTENT : undefined, reportLabelRoom];
}
