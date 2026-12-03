import '../../../packages/design-tokens/dist/styles.css';
import './styles.css';

import { TrueSheetProvider } from '@lodev09/react-native-true-sheet';
import type { Preview, StoryContext } from '@storybook/react-native-web-vite';
import { Theme, ThemeProvider } from '@metamask/design-system-twrnc-preset';
import { darkTheme, lightTheme } from '@metamask/design-tokens';
import React, { type PropsWithChildren } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Background options keyed by name so Storybook 8+ options API and
// context.globals.backgrounds.value (which returns the key) both work correctly.
const backgroundOptions = {
  light: { name: 'light', value: lightTheme.colors.background.default },
  dark: { name: 'dark', value: darkTheme.colors.background.default },
};

function themeFromKey(key?: string): Theme {
  return key === 'light' ? Theme.Light : Theme.Dark;
}

type ThemeDecoratorProps = PropsWithChildren<{ selectedKey?: string }>;

const ThemeDecorator = ({ children, selectedKey }: ThemeDecoratorProps) => {
  const theme = themeFromKey(selectedKey);

  return (
    <GestureHandlerRootView style={{ flex: 1, position: 'relative' }}>
      <SafeAreaProvider>
        <ThemeProvider theme={theme}>
          <TrueSheetProvider>{children}</TrueSheetProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const preview: Preview = {
  decorators: [
    (Story: React.ComponentType, context: StoryContext) => {
      const selectedKey = context.globals?.backgrounds?.value as
        | string
        | undefined;
      return (
        <ThemeDecorator selectedKey={selectedKey}>
          <Story />
        </ThemeDecorator>
      );
    },
  ],
  parameters: {
    options: {
      storySort: {
        order: ['Components', 'Patterns', 'Temp Components', '*'],
      },
    },
    backgrounds: {
      options: backgroundOptions,
    },
    layout: 'fullscreen',
    // Automated a11y checks are disabled for React Native web stories because
    // react-native-web renders View/Text as divs without HTML semantics, which
    // produces false positives from axe. Use the a11y panel in Storybook UI for
    // manual review instead.
    a11y: {
      test: 'off',
    },
  },
  initialGlobals: {
    backgrounds: { value: 'light' },
  },
};

export default preview;
