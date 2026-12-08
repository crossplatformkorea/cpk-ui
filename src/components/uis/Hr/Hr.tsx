import React from 'react';
import {View} from 'react-native';
import type {ViewProps} from 'react-native';
import {styled} from 'kstyled';
import {getTheme} from '../../../utils/theme';

const StyledHr = styled(View)`
  height: 0.5px;
  width: 100%;
  background-color: ${({theme}) => getTheme(theme).role.border};
`;

/** The props of `Hr`: those of React Native's `View`. */
export type HrProps = ViewProps;

// Memoized Hr component for performance optimization
export const Hr = React.memo(StyledHr);
