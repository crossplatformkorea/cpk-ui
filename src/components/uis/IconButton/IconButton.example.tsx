import {useState} from 'react';
import {View} from 'react-native';

import {IconButton} from './IconButton';

export default function ArticleToolbar() {
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  return (
    <View style={{flexDirection: 'row', gap: 8}}>
      <IconButton
        accessibilityLabel={liked ? 'Remove like' : 'Like'}
        icon={liked ? 'HeartFill' : 'Heart'}
        onPress={() => setLiked((value) => !value)}
        type="text"
      />
      <IconButton
        accessibilityLabel={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
        icon={bookmarked ? 'BookmarkSimpleFill' : 'BookmarkSimple'}
        onPress={() => setBookmarked((value) => !value)}
        type="text"
      />
    </View>
  );
}
