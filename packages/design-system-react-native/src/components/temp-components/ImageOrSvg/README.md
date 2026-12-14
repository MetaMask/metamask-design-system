# ImageOrSvg

ImageOrSvg is used to render flexible image and SVG elements within an interface. Raster images are rendered with `expo-image` so remote URIs are cached on disk.

```tsx
import { ImageOrSvg } from '@metamask/design-system-react-native';

<ImageOrSvg src={{ uri: 'https://example.com/image.png' }} />;
```

## Props

### `src`

The source of the image or SVG to render.

Remote URLs whose path ends in `.png`, `.jpg`, `.jpeg`, `.webp`, or `.gif` are treated as raster images. Sources with custom request headers are passed directly to the image renderer without a format check.

Other remote URLs get at most one `HEAD` request per app session. On the first check, the image starts loading immediately, but image failure callbacks are held until the format is known or the check times out. If the check fails or times out, a later mount can render from a recovery download without sending another `HEAD` request. A failed recovery reports an image error without another download on that mount. If the download returns 404, subsequent mounts also report the error without requesting the URL again during the session.

| TYPE                                                    | REQUIRED | DEFAULT     |
| ------------------------------------------------------- | -------- | ----------- |
| `number \| ComponentType<SvgProps> \| { uri?: string }` | Yes      | `undefined` |

```tsx
<ImageOrSvg src={{ uri: 'https://example.com/image.png' }} />
<ImageOrSvg src={require('./local-image.png')} />
```

### `width`

The width of the image or SVG.

| TYPE               | REQUIRED | DEFAULT     |
| ------------------ | -------- | ----------- |
| `number \| string` | No       | `undefined` |

```tsx
<ImageOrSvg src={{ uri: 'https://example.com/image.png' }} width={100} />
```

### `height`

The height of the image or SVG.

| TYPE               | REQUIRED | DEFAULT     |
| ------------------ | -------- | ----------- |
| `number \| string` | No       | `undefined` |

```tsx
<ImageOrSvg src={{ uri: 'https://example.com/image.png' }} height={100} />
```

### `onImageLoad`

Callback triggered when the image has loaded successfully.

| TYPE                                  | REQUIRED | DEFAULT     |
| ------------------------------------- | -------- | ----------- |
| `(event: ImageLoadEventData) => void` | No       | `undefined` |

```tsx
<ImageOrSvg
  src={{ uri: 'https://example.com/image.png' }}
  onImageLoad={() => console.log('Image loaded')}
/>
```

### `onImageError`

Callback triggered when there is an error loading the image.

| TYPE                                        | REQUIRED | DEFAULT     |
| ------------------------------------------- | -------- | ----------- |
| `(errorEvent: ImageErrorEventData) => void` | No       | `undefined` |

```tsx
<ImageOrSvg
  src={{ uri: 'https://example.com/image.png' }}
  onImageError={() => console.log('Image error')}
/>
```

### `onSvgError`

Callback triggered when there is an error loading the SVG.

| TYPE                     | REQUIRED | DEFAULT     |
| ------------------------ | -------- | ----------- |
| `(error: Error) => void` | No       | `undefined` |

```tsx
<ImageOrSvg
  src={{ uri: 'https://example.com/image.svg' }}
  onSvgError={() => console.log('SVG error')}
/>
```

### `className`

Use the `className` prop to add Tailwind CSS classes to the component. These classes are applied after the component's default classes, allowing you to:

- Add new styles that don't exist in the default component
- Override the component's default styles when needed

| TYPE     | REQUIRED | DEFAULT     |
| -------- | -------- | ----------- |
| `string` | No       | `undefined` |

```tsx
import { ImageOrSvg } from '@metamask/design-system-react-native';

// Add additional styles
<ImageOrSvg
  src={{ uri: 'https://example.com/image.png' }}
  className="border-2 border-primary-100"
/>

// Override default styles
<ImageOrSvg
  src={{ uri: 'https://example.com/image.png' }}
  className="!rounded-lg"
/>
```

### `style`

Use the `style` prop to customize the component's appearance with React Native styles. For consistent styling, prefer using `className` with Tailwind classes when possible, and use `style` for dynamic values or styles not available in Tailwind.

| TYPE                   | REQUIRED | DEFAULT     |
| ---------------------- | -------- | ----------- |
| `StyleProp<ViewStyle>` | No       | `undefined` |

```tsx
const styles = StyleSheet.create({
  custom: {
    marginVertical: 8,
    marginHorizontal: 16,
  },
});

export const StyleExample = () => (
  <ImageOrSvg
    src={{ uri: 'https://example.com/image.png' }}
    style={styles.custom}
  />
);
```

## References

[MetaMask Design System Guides](https://www.notion.so/MetaMask-Design-System-Guides-Design-f86ecc914d6b4eb6873a122b83c12940)
