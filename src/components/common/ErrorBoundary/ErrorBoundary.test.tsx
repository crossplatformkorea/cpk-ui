import React from 'react';
import {Text} from 'react-native';
import {render} from '@testing-library/react-native';

import {ErrorBoundary} from './ErrorBoundary';

function ThrowingChild(): never {
  throw new Error('Preview failure');
}

describe('[ErrorBoundary]', () => {
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('renders children while healthy', () => {
    const {getByText} = render(
      <ErrorBoundary>
        <Text>Healthy content</Text>
      </ErrorBoundary>,
    );

    expect(getByText('Healthy content')).toBeTruthy();
  });

  it('renders the default fallback and reports errors', () => {
    const onError = jest.fn();
    const {getByText} = render(
      <ErrorBoundary onError={onError}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(getByText('Something went wrong')).toBeTruthy();
    expect(getByText('Preview failure')).toBeTruthy();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('renders a custom fallback', () => {
    const {getByText} = render(
      <ErrorBoundary fallback={<Text>Recovery content</Text>}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(getByText('Recovery content')).toBeTruthy();
  });

  it('renders nothing for a null fallback', () => {
    const {queryByText, toJSON} = render(
      <ErrorBoundary fallback={null}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(queryByText('Something went wrong')).toBeNull();
    expect(toJSON()).toBeNull();
  });

  it('renders nothing for a false fallback, as for a condition that fails', () => {
    const showDetails = false;
    const {queryByText, toJSON} = render(
      <ErrorBoundary fallback={showDetails && <Text>Details</Text>}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(queryByText('Something went wrong')).toBeNull();
    expect(toJSON()).toBeNull();
  });

  it('announces the default fallback as an alert', () => {
    const {getByRole} = render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(getByRole('alert')).toHaveTextContent(
      'Something went wrongPreview failure',
    );
    expect(getByRole('alert')).toHaveProp(
      'accessibilityLiveRegion',
      'assertive',
    );
  });

  it('applies style to the default fallback', () => {
    const {getByRole} = render(
      <ErrorBoundary style={{padding: 40}}>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(getByRole('alert')).toHaveStyle({flex: 1, padding: 40});
  });
});
