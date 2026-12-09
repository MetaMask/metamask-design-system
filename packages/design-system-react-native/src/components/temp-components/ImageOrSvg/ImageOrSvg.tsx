import { Image } from 'expo-image';
import React, { useCallback, useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';
import { SvgUri } from 'react-native-svg';

import type { ImageOrSvgProps } from './ImageOrSvg.types';

export const ImageOrSvg = ({
  src,
  width,
  height,
  onImageLoad,
  onImageError,
  onSvgError,
  style,
  imageProps,
  svgProps,
}: ImageOrSvgProps) => {
  const remoteUri =
    typeof src === 'number' || typeof src === 'function' ? undefined : src.uri;
  // Track the URI whose HEAD response classified it as SVG. Comparing against
  // the current URI prevents a previous SVG/PNG result from being applied to a
  // different source while its response is still pending.
  const [svgUri, setSvgUri] = useState<string | null>(null);

  const checkSvgContentType = useCallback(
    async (uri: string, signal: AbortSignal) => {
      try {
        const response = await fetch(uri, { method: 'HEAD', signal });
        // If no header is returned, fallback to an empty string.
        const contentType = response.headers.get('Content-Type') || '';
        return contentType.includes('image/svg+xml');
      } catch {
        return false;
      }
    },
    [],
  );

  useEffect(() => {
    // data: URIs are classified during render; empty URIs render an image.
    if (!remoteUri || remoteUri.slice(0, 5).toLowerCase() === 'data:') {
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    void checkSvgContentType(remoteUri, controller.signal).then((nextIsSvg) => {
      if (!cancelled) {
        setSvgUri(nextIsSvg ? remoteUri : null);
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [remoteUri, checkSvgContentType]);

  // `width` accepts strings (for example percentages), which RN's
  // `DimensionValue` union does not model. Cast at this styling boundary only.
  const imageStyle = [{ width, height }, style] as StyleProp<ImageStyle>;

  // CASE 1: local image (src is a number)
  if (typeof src === 'number') {
    return (
      <Image
        source={src}
        style={imageStyle}
        contentFit="contain"
        onLoad={onImageLoad}
        onError={onImageError}
        {...imageProps}
      />
    );
  }

  // CASE 2: Local SVG component (src is a React component)
  if (typeof src === 'function') {
    const LocalSvg = src;
    return <LocalSvg width={width} height={height} {...svgProps} />;
  }

  // CASE 3: Remote image or SVG (src is an object with a uri)
  const isSvg =
    remoteUri !== undefined &&
    (remoteUri.slice(0, 5).toLowerCase() === 'data:'
      ? remoteUri.toLowerCase().startsWith('data:image/svg+xml')
      : svgUri === remoteUri);

  if (isSvg && remoteUri) {
    return (
      <SvgUri
        uri={remoteUri}
        width={width}
        height={height}
        onError={onSvgError}
        style={style}
        {...svgProps}
      />
    );
  }
  // expo-image caches by URI on disk by default, unlike react-native's
  // plain `Image`, which otherwise re-fetches the same remote icon every
  // time this component remounts (e.g. on list re-renders).
  return (
    <Image
      source={remoteUri ? { uri: remoteUri } : undefined}
      style={imageStyle}
      contentFit="contain"
      onLoad={onImageLoad}
      onError={onImageError}
      {...imageProps}
    />
  );
};
