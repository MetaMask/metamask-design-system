import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';
import { SvgUri } from 'react-native-svg';

import type { ImageOrSvgProps } from './ImageOrSvg.types';

// Match only extensions in the path, not the hostname, query, or fragment.
const RASTER_URL =
  /^https?:\/\/[^/?#]+\/[^?#]*\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/iu;

// Keep both pending checks and completed results for the JS session. Eviction
// would cause repeat requests for popular or missing icons on later mounts.
const svgByUri = new Map<string, boolean | Promise<boolean>>();

const checkSvgContentType = async (uri: string): Promise<boolean> => {
  try {
    const response = await fetch(uri, { method: 'HEAD' });
    return (
      response.ok &&
      (response.headers.get('Content-Type') ?? '')
        .toLowerCase()
        .includes('image/svg+xml')
    );
  } catch {
    return false;
  }
};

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
  const isDataUri = remoteUri?.slice(0, 5).toLowerCase() === 'data:';
  const [svgUri, setSvgUri] = useState<string>();

  useEffect(() => {
    if (!remoteUri || isDataUri || RASTER_URL.test(remoteUri)) {
      return undefined;
    }

    let result = svgByUri.get(remoteUri);
    if (typeof result === 'boolean') {
      // A pending check can finish between this render and its effect.
      if (result) {
        setSvgUri(remoteUri);
      }
      return undefined;
    }

    if (!result) {
      result = checkSvgContentType(remoteUri).then((isSvg) => {
        svgByUri.set(remoteUri, isSvg);
        return isSvg;
      });
      svgByUri.set(remoteUri, result);
    }

    let active = true;
    void result.then((isSvg) => {
      if (active && isSvg) {
        setSvgUri(remoteUri);
      }
    });

    return () => {
      // Detach this instance without cancelling the shared HEAD request.
      active = false;
    };
  }, [remoteUri, isDataUri]);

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
    remoteUri &&
    (isDataUri
      ? remoteUri.toLowerCase().startsWith('data:image/svg+xml')
      : svgUri === remoteUri || svgByUri.get(remoteUri) === true);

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
      source={src}
      style={imageStyle}
      contentFit="contain"
      onLoad={onImageLoad}
      onError={onImageError}
      {...imageProps}
    />
  );
};
