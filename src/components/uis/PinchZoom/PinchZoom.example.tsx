import {useRef, useState} from 'react';
import {View} from 'react-native';

import {Button} from '../Button/Button';
import {Typography} from '../Typography/Typography';
import {PinchZoom, type PinchZoomRef} from './PinchZoom';

export default function FloorPlan() {
  const zoom = useRef<PinchZoomRef>(null);
  const [scale, setScale] = useState(1);

  return (
    <View style={{gap: 12}}>
      <View style={{height: 240, overflow: 'hidden'}}>
        <PinchZoom
          accessibilityLabel="Floor plan of Hall A, rows 1 to 24, seats 1 to 40"
          onScaleChanged={setScale}
          ref={zoom}
          style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}
        >
          <Typography.Heading2>Hall A</Typography.Heading2>
          <Typography.Body3>Rows 1 to 24, seats 1 to 40</Typography.Body3>
        </PinchZoom>
      </View>
      <View style={{flexDirection: 'row', gap: 8}}>
        <Button
          onPress={() => zoom.current?.setValues({scale: scale + 1})}
          text="Zoom in"
          type="outlined"
        />
        <Button
          onPress={() =>
            zoom.current?.setValues({scale: 1, translate: {x: 0, y: 0}})
          }
          text="Reset"
          type="text"
        />
      </View>
    </View>
  );
}
