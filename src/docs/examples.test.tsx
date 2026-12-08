import path from 'path';
import React, {type ComponentType} from 'react';
import {render} from '@testing-library/react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

import {CpkProvider} from '../providers';

const {listExampleFiles} = jest.requireActual<{
  listExampleFiles: (directory: string) => string[];
}>('../../scripts/example-source');

const examples = listExampleFiles(path.join(__dirname, '..', 'components'));

// Each component page prints one of these files as its usage example. They
// are type-checked and linted with the rest of the source; this renders each
// one, so an example that throws or warns never reaches the page.
describe('usage examples', () => {
  it.each(examples.map((file) => [path.basename(file), file]))(
    '%s renders inside the provider without an error',
    (_name, file) => {
      const consoleError = jest.spyOn(console, 'error');
      const {default: Example} = jest.requireActual<{default: ComponentType}>(
        file,
      );

      const {toJSON} = render(
        <GestureHandlerRootView>
          <CpkProvider>
            <Example />
          </CpkProvider>
        </GestureHandlerRootView>,
      );

      expect(toJSON()).not.toBeNull();
      expect(consoleError).not.toHaveBeenCalled();
    },
  );
});
