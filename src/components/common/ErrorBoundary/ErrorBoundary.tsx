import React, {Component, type ReactNode} from 'react';
import {View, Text} from 'react-native';
import type {StyleProp, ViewStyle, TextStyle} from 'react-native';

export interface ErrorBoundaryProps {
  /**
   * The part of the screen to guard. It is shown as it is until a component
   * inside it throws while rendering.
   */
  children: ReactNode;
  /**
   * Shown in place of `children` after an error. Left out, a plain panel
   * shows "Something went wrong" and the message of the error; `null` shows
   * nothing. It does not receive the error: read that in `onError`.
   */
  fallback?: ReactNode;
  /**
   * Called with the error and React's component stack when the boundary
   * catches an error. Report the error to your logging service here.
   */
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  /**
   * Style of the default fallback panel, applied after its own. It is not
   * applied to `children` or to a `fallback` of your own.
   */
  style?: StyleProp<ViewStyle>;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(error: Error): State {
    return {hasError: true, error};
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.props.onError?.(error, errorInfo);

    // Log error in development
    if (__DEV__) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      // `null` is an answer too: show nothing in place of the content.
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <View
          // One element that is announced when it replaces the content: the
          // alert role does that on the web, the live region on Android.
          accessible
          accessibilityLiveRegion="assertive"
          accessibilityRole="alert"
          style={[defaultErrorStyle.container, this.props.style]}
        >
          <Text style={defaultErrorStyle.title}>Something went wrong</Text>
          <Text style={defaultErrorStyle.message}>
            {this.state.error?.message || 'An unexpected error occurred'}
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

// Fixed colors, not theme tokens: the fallback also has to render when the
// provider itself is what failed. Both text colors pass 4.5:1 on the surface.
const defaultErrorStyle = {
  container: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: '#B02A37',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#565E64',
    textAlign: 'center' as const,
  },
} satisfies Record<string, StyleProp<ViewStyle | TextStyle>>;
