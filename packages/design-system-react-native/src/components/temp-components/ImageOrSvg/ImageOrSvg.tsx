import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';
import { SvgFromXml, SvgUri } from 'react-native-svg';

import type { ImageOrSvgBaseProps, ImageOrSvgProps } from './ImageOrSvg.types';

// Match only extensions in the path, not the hostname, query, or fragment.
const RASTER_URL =
  /^https?:\/\/[^/?#]+\/[^?#]*\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/iu;

const FORMAT_REQUEST_TIMEOUT_MS = 5_000;
const SVG_CONTENT_TYPE = /^image\/svg\+xml(?:\s*;|$)/iu;

type Format = 'image' | 'svg' | 'unknown';
type FormatResult = Format | { xml: string };
type RasterProps = ImageOrSvgBaseProps & { src: number | { uri?: string } };

// Keep the classification for the session, not downloaded SVG bodies.
const formatByUri = new Map<string, Format | Promise<FormatResult>>();

const requestFormat = async (
  uri: string,
  method: 'HEAD' | 'GET',
  signal: AbortSignal,
): Promise<FormatResult> => {
  const response = await fetch(uri, { method, signal });
  if (response.status === 404) {
    return 'image';
  }
  if (!response.ok) {
    return 'unknown';
  }
  if (!SVG_CONTENT_TYPE.test(response.headers.get('Content-Type') ?? '')) {
    return 'image';
  }
  return method === 'HEAD' ? 'svg' : { xml: await response.text() };
};

const checkFormat = async (
  uri: string,
  method: 'HEAD' | 'GET',
): Promise<FormatResult> => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<'unknown'>((resolve) => {
    timer = setTimeout(() => {
      // Release subscribers even if the native transport does not reject on abort.
      resolve('unknown');
      controller.abort();
    }, FORMAT_REQUEST_TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      requestFormat(uri, method, controller.signal),
      deadline,
    ]);
  } catch {
    return 'unknown';
  } finally {
    clearTimeout(timer);
  }
};

const lookupFormat = (uri: string): Format | Promise<FormatResult> => {
  const cached = formatByUri.get(uri);
  if (cached !== undefined && cached !== 'unknown') {
    return cached;
  }

  // After an inconclusive HEAD, inspect the actual response on a later mount.
  // Never send a second HEAD, and let concurrent mounts share the recovery GET.
  const pending = checkFormat(uri, cached === undefined ? 'HEAD' : 'GET').then(
    (result) => {
      formatByUri.set(uri, typeof result === 'string' ? result : 'svg');
      return result;
    },
  );
  formatByUri.set(uri, pending);
  return pending;
};

const RasterImage = ({
  src,
  width,
  height,
  onImageLoad,
  onImageError,
  style,
  imageProps,
}: RasterProps) => (
  <Image
    source={src}
    // React Native's DimensionValue does not model all supported string widths.
    style={[{ width, height }, style] as StyleProp<ImageStyle>}
    contentFit="contain"
    onLoad={onImageLoad}
    onError={onImageError}
    {...imageProps}
  />
);

const RemoteSvg = ({
  uri,
  xml,
  width,
  height,
  style,
  onSvgError,
  svgProps,
}: ImageOrSvgBaseProps & { uri: string; xml?: string }) => {
  const props = { width, height, style, onError: onSvgError, ...svgProps };
  return xml === undefined ? (
    <SvgUri uri={uri} {...props} />
  ) : (
    <SvgFromXml xml={xml} {...props} />
  );
};

const ProbedImage = ({ uri, ...props }: RasterProps & { uri: string }) => {
  const [format, setFormat] = useState<FormatResult | undefined>(() => {
    const cached = formatByUri.get(uri);
    return cached === 'image' || cached === 'svg' ? cached : undefined;
  });

  useEffect(() => {
    const result = lookupFormat(uri);
    if (typeof result === 'string') {
      setFormat(result);
      return undefined;
    }

    let active = true;
    void result.then((resolved) => {
      if (active) {
        setFormat(resolved);
      }
    });
    return () => {
      active = false;
    };
  }, [uri]);

  // Do not start a raster load that can report an error before an SVG is identified.
  if (format === undefined) {
    return null;
  }
  if (typeof format === 'object') {
    return <RemoteSvg uri={uri} xml={format.xml} {...props} />;
  }
  return format === 'svg' ? (
    <RemoteSvg uri={uri} {...props} />
  ) : (
    <RasterImage {...props} />
  );
};

export const ImageOrSvg = (props: ImageOrSvgProps) => {
  const { src, width, height, svgProps } = props;
  if (typeof src === 'function') {
    const LocalSvg = src;
    return <LocalSvg width={width} height={height} {...svgProps} />;
  }

  const uri = typeof src === 'number' ? undefined : src.uri;
  if (uri && /^data:image\/svg\+xml/iu.test(uri)) {
    return <RemoteSvg key={uri} uri={uri} {...props} />;
  }
  if (uri && !/^data:/iu.test(uri) && !RASTER_URL.test(uri)) {
    return <ProbedImage key={uri} uri={uri} {...props} src={src} />;
  }
  return <RasterImage {...props} src={src} />;
};
