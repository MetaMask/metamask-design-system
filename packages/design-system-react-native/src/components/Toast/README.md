# Toast

Toast is a component that slides down from the top of the screen. It is typically used to show post-confirmation information such as account switches, network changes, or transaction confirmations.

```tsx
import { Button, Toaster, toast } from '@metamask/design-system-react-native';

const Demo = () => {
  return (
    <>
      <Button
        onPress={() => {
          toast({
            title: 'Title is sentence case no period',
            description: "Description shouldn't repeat title. 1-3 lines.",
          });
        }}
      >
        Show toast
      </Button>
      <Toaster />
    </>
  );
};
```

## Usage

Render the `Toaster` component once in your app, then create a toast by calling `toast(...)`.

```tsx
import { Button, Toaster, toast } from '@metamask/design-system-react-native';

const Demo = () => {
  return (
    <>
      <Button
        onPress={() => {
          toast({
            title: 'Title is sentence case no period',
            description: "Description shouldn't repeat title. 1-3 lines.",
          });
        }}
      >
        Show toast
      </Button>
      <Toaster />
    </>
  );
};
```

`<Toaster />` must be rendered exactly once. On mount it registers the `toast(...)` / `toast.dismiss()` API so it can be called from anywhere in your app.

On iOS, `Toaster` automatically renders an active toast in a `FullWindowOverlay` so it appears above native-stack screens. The overlay is absent while idle and remains mounted through the toast's exit animation. On Android, the toast renders directly to preserve its top positioning. Consumers don't need to add their own platform-specific overlay wrapper.

The active toast root uses the stable `TOASTER_TOAST_TEST_ID` (`toaster-toast`) by default and is absent while idle. Import the constant for test selectors instead of duplicating its string value. Pass a custom `testID` to `Toaster` when an app-specific selector is required.

Call `toast.dismiss()` to dismiss the currently visible toast.

Use `closeButtonProps` to access the close button element when you need to set a `testID` or override its accessibility label. With the `toast(...)` / `<Toaster />` flow the close button is shown by default. Pass `showCloseButton: false` to hide it (swipe, auto-dismiss, and `toast.dismiss()` still work). For direct `<Toast />` rendering, provide `onClose` to render the close button.

`toast(...)` and `toast.dismiss()` throw a descriptive error if called before `<Toaster />` is mounted.

### `title`

Use `title` for the primary message. Use `titleProps` to access the title `Text` element when you need to set a `testID`, accessibility props, or other `Text` overrides.

```tsx
toast({
  title: 'Account switched',
});
```

### `description`

Use `description` for supporting content below the title. Use `descriptionProps` to access the description `Text` element when you need to set a `testID`, accessibility props, or other `Text` overrides.

```tsx
toast({
  title: 'Account switched',
  description: 'You are now using Account 2.',
});
```

### `severity`

Use `severity` to show a semantic default start icon. Use `iconAlertProps` to access the default `IconAlert` element when you need to set a `testID`, accessibility props, or other icon overrides for a non-default severity.

Available severities:

- `ToastSeverity.Default` - No default leading icon
- `ToastSeverity.Success`
- `ToastSeverity.Warning`
- `ToastSeverity.Danger`

```tsx
toast({
  title: 'Network changed',
  description: 'You are now connected to Linea.',
  severity: ToastSeverity.Success,
});
```

### `actionButtonOnPress`

Use `actionButtonOnPress` together with `actionButtonLabel` when the toast needs a secondary action. Use `actionButtonProps` to access the rendered button element when you need to set a `testID`, accessibility props, or other button overrides.

```tsx
toast({
  title: 'Privacy policy update',
  description: 'Review how Consensys handles your data.',
  actionButtonLabel: 'Read more',
  actionButtonOnPress: () => {
    console.log('Action pressed');
  },
});
```

### `startAccessory`

Use `startAccessory` to replace the default severity icon with custom content such as an icon, avatar, or network badge. Use `children` and `childrenWrapperProps` when you need to render additional content below the description, or to access that content wrapper for a `testID` and other view-level overrides.

```tsx
import { Icon, IconName, IconSize } from '@metamask/design-system-react-native';

toast({
  title: 'Withdrawal pending',
  description: 'Your withdrawal is processing.',
  startAccessory: <Icon name={IconName.Clock} size={IconSize.Lg} />,
});
```

### `className`

Use `className` to add Tailwind CSS classes to the toast surface. These classes are applied after the component's default classes, so they can add styles or override defaults.

`className` is available at two levels:

- Per toast: pass `className` to `<Toast />` or in the `toast({...})` options.
- Toaster level: pass `className` to `<Toaster />`; it applies to the toast the Toaster renders.

When both levels provide classes, the Toaster-level classes come first and the per-toast classes come after, so a per-toast `className` wins on conflicts with the Toaster-level one.

```tsx
<Toaster className="mx-2" />;

toast({
  title: 'Account switched',
  className: 'my-1',
});
```

> **Migrating from `twClassName`:** `twClassName` still works but is deprecated. Rename it to `className`. If both are passed, classes merge in this order: the component's own classes, then `twClassName`, then `className`, so `className` wins on conflicts.

## Toast Options

- `title`, `titleProps` - Main toast content and optional text props.
- `description`, `descriptionProps` - Optional secondary content and text props.
- `children`, `childrenWrapperProps` - Optional extra content rendered below the description.
- `actionButtonLabel`, `actionButtonOnPress`, `actionButtonProps` - Optional action button content and handler.
- `onClose` - Optional callback invoked when the close button is pressed. Use this for side effects, or to dismiss a direct-rendered `Toast`. A direct-rendered `Toast` only shows a close button when `onClose` is provided.
- `showCloseButton` - Imperative `toast(...)` only. When `false`, hides the close button. Defaults to `true`.
- `closeButtonProps` - Optional non-behavioral props merged onto the close `ButtonIcon` when it is rendered.
- `startAccessory` - Optional leading accessory that overrides the severity icon.
- `severity` - Optional semantic state used to choose the default icon. Defaults to `ToastSeverity.Default`, which shows no icon.
- `iconAlertProps` - Optional props merged onto the default `IconAlert`.
- `topOffset` - Optional extra offset from the top of the screen.
- `hasNoTimeout` - When `true`, the toast stays visible until dismissed.

## References

[MetaMask Design System Guides](https://www.notion.so/MetaMask-Design-System-Guides-Design-f86ecc914d6b4eb6873a122b83c12940)

## Content guidelines

- Sentence case throughout
- `description`: full sentence ending with a period
- Action button label: sentence case, no period, no exclamation point
