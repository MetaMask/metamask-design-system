/**
 * Storybook web shim for @rive-app/react-native.
 *
 * @rive-app/react-native depends on react-native-nitro-modules, which targets
 * native iOS/Android runtimes and cannot be bundled by Vite for web Storybook.
 * Provide no-op stubs so stories and docgen for PullToRefresh run in the browser.
 */
import React from 'react';
import { View } from 'react-native';

export const Alignment = {
  Center: 'Center',
} as const;

export const Fit = {
  Contain: 'Contain',
} as const;

export const RiveView = (props: Record<string, unknown>) =>
  React.createElement(View, props);

export function useRive() {
  return { riveViewRef: null, setHybridRef: () => undefined };
}

export function useRiveFile() {
  return { riveFile: null, isLoading: false, error: null };
}

export function useViewModelInstance() {
  return { instance: null, error: null };
}
