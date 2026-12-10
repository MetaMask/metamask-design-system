# BottomSheet

BottomSheet is a sheet component that slides up from the bottom of the screen. It renders a native sheet with [`@lodev09/react-native-true-sheet`](https://github.com/lodev09/react-native-true-sheet), so dragging, dismissal, keyboard handling, and screen reader support come from the platform. The sheet opens when it mounts and accepts a `goBack` callback for navigation integration.

```tsx
import { BottomSheet } from '@metamask/design-system-react-native';

<BottomSheet goBack={() => navigation.goBack()}>
  <Text>Sheet content</Text>
</BottomSheet>;
```

## Setup

BottomSheet needs the `@lodev09/react-native-true-sheet` peer dependency, React Native 0.82 or newer, and the New Architecture. Install it in your app and rebuild the native project (it does not run in Expo Go):

```bash
yarn add @lodev09/react-native-true-sheet
cd ios && pod install
```

In Jest, replace the native module with a CommonJS stand-in. The library's `/mock` entry is ES-only, so Jest cannot require it directly:

```js
// jest.setup.js
jest.mock('@lodev09/react-native-true-sheet', () =>
  require('./test-utils/trueSheetMock'),
);
```

```js
// test-utils/trueSheetMock.js
const React = require('react');
const { View } = require('react-native');

class TrueSheet extends React.Component {
  present = jest.fn(() => Promise.resolve());

  dismiss = jest.fn(() => Promise.resolve());

  render() {
    return React.createElement(
      View,
      { style: this.props.style },
      this.props.children,
    );
  }
}

module.exports = {
  TrueSheet,
  TrueSheetProvider: ({ children }) => children,
};
```

The sheet is presented in a native layer above your app, so views rendered outside it (such as a toaster at the app root) appear behind it.

## Props

### `goBack`

Optional callback that will be invoked when sheet closes (used to navigate back). Typically `navigation.goBack()` from React Navigation.

| TYPE       | REQUIRED |
| ---------- | -------- |
| `function` | Yes      |

```tsx
<BottomSheet goBack={() => navigation.goBack()}>
  <Text>Content</Text>
</BottomSheet>
```

### `children`

Content to display inside the sheet.

| TYPE        | REQUIRED | DEFAULT     |
| ----------- | -------- | ----------- |
| `ReactNode` | No       | `undefined` |

```tsx
<BottomSheet goBack={goBack}>
  <BottomSheetHeader onClose={goBack}>Title</BottomSheetHeader>
  <Box className="p-4">
    <Text>Sheet body</Text>
  </Box>
  <BottomSheetFooter
    primaryButtonProps={{ children: 'Confirm', onPress: goBack }}
    secondaryButtonProps={{ children: 'Cancel', onPress: goBack }}
  />
</BottomSheet>
```

### `onClose`

Optional callback triggered when the sheet is fully dismissed. Receives `hasPendingAction` indicating whether a post-close callback is queued.

| TYPE                                   | REQUIRED | DEFAULT     |
| -------------------------------------- | -------- | ----------- |
| `(hasPendingAction?: boolean) => void` | No       | `undefined` |

```tsx
<BottomSheet
  goBack={goBack}
  onClose={(hasPendingAction) => console.log('closed', hasPendingAction)}
>
  <Text>Content</Text>
</BottomSheet>
```

### `onOpen`

Optional callback triggered when the sheet is fully opened.

| TYPE                                   | REQUIRED | DEFAULT     |
| -------------------------------------- | -------- | ----------- |
| `(hasPendingAction?: boolean) => void` | No       | `undefined` |

```tsx
<BottomSheet goBack={goBack} onOpen={() => console.log('opened')}>
  <Text>Content</Text>
</BottomSheet>
```

### `isInteractable`

Optional boolean indicating whether the user can dismiss the sheet. When `false`, swiping, tapping the overlay, and the Android back button do not dismiss the sheet, and the drag handle is not visible. Close it with the ref's `onCloseBottomSheet` instead.

| TYPE      | REQUIRED | DEFAULT |
| --------- | -------- | ------- |
| `boolean` | No       | `true`  |

```tsx
<BottomSheet goBack={goBack} isInteractable={false}>
  <Text>Non-dismissable sheet</Text>
</BottomSheet>
```

### `isFullscreen`

Optional boolean to expand the sheet to the full screen height.

| TYPE      | REQUIRED | DEFAULT |
| --------- | -------- | ------- |
| `boolean` | No       | `false` |

```tsx
<BottomSheet goBack={goBack} isFullscreen>
  <Text>Full-screen sheet</Text>
</BottomSheet>
```

### `scrollableRef`

Optional ref to a `ScrollView` or `FlatList` rendered inside the sheet. Pass it whenever the sheet contains scrollable content so the native sheet can coordinate scrolling with dragging, keyboard insets, and content-based sizing.

| TYPE                           | REQUIRED | DEFAULT     |
| ------------------------------ | -------- | ----------- |
| `RefObject<ScrollView \| ...>` | No       | `undefined` |

```tsx
const scrollableRef = useRef<ScrollView>(null);

<BottomSheet goBack={goBack} scrollableRef={scrollableRef}>
  <BottomSheetHeader onClose={goBack}>Select a token</BottomSheetHeader>
  <ScrollView ref={scrollableRef}>{tokenRows}</ScrollView>
</BottomSheet>;
```

### `keyboardAvoidingViewEnabled`

> **Deprecated:** The native sheet always moves above the keyboard, so this prop has no effect. Remove it.

| TYPE      | REQUIRED | DEFAULT     |
| --------- | -------- | ----------- |
| `boolean` | No       | `undefined` |

### `className`

Use the `className` prop to add Tailwind CSS classes to the sheet content container.

| TYPE     | REQUIRED | DEFAULT     |
| -------- | -------- | ----------- |
| `string` | No       | `undefined` |

```tsx
<BottomSheet goBack={goBack} className="rounded-t-xl">
  <Text>Custom styled sheet</Text>
</BottomSheet>
```

> **Migrating from `twClassName`:** `twClassName` still works but is deprecated. Rename it to `className`. If both are passed, classes merge in this order: the component's own classes, then `twClassName`, then `className`, so `className` wins on conflicts.

### `style`

Use the `style` prop to apply React Native styles to the sheet content container. `style` wins over `className` on conflicts.

| TYPE                   | REQUIRED | DEFAULT     |
| ---------------------- | -------- | ----------- |
| `StyleProp<ViewStyle>` | No       | `undefined` |

```tsx
import { useTailwind } from '@metamask/design-system-twrnc-preset';

export const Example = () => {
  const tw = useTailwind();
  return (
    <BottomSheet goBack={goBack} style={tw.style('opacity-90')}>
      <Text>Custom opacity</Text>
    </BottomSheet>
  );
};
```

## Imperative API (Ref)

Use a ref to open or close the sheet programmatically. Each method accepts an optional callback fired after the animation completes. Close the sheet through the ref (rather than unmounting it) so it animates out and `goBack` runs.

```tsx
import { useRef } from 'react';
import { BottomSheet } from '@metamask/design-system-react-native';
import type { BottomSheetRef } from '@metamask/design-system-react-native';

const sheetRef = useRef<BottomSheetRef>(null);

// Open the sheet
sheetRef.current?.onOpenBottomSheet(() => {
  console.log('sheet opened');
});

// Close the sheet
sheetRef.current?.onCloseBottomSheet(() => {
  console.log('sheet closed');
});

<BottomSheet ref={sheetRef} goBack={goBack}>
  <Text>Content</Text>
</BottomSheet>;
```

## References

[MetaMask Design System Guides](https://www.notion.so/MetaMask-Design-System-Guides-Design-f86ecc914d6b4eb6873a122b83c12940)

## Content guidelines

Compose a bottom sheet with `BottomSheetHeader`, body content, and `BottomSheetFooter`.

- `BottomSheetHeader` children: sentence case, no period
- `BottomSheet` children: sentence case for string body content; complete sentences end with a period
- `BottomSheetFooter` button labels (`primaryButtonProps.children`, `secondaryButtonProps.children`): sentence case, no period
- Use the guidance for any nested components used in the body
