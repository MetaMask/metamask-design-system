import { Image } from 'expo-image';
import type { ImageErrorEventData } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';
import { SvgFromXml, SvgUri } from 'react-native-svg';

import type { ImageOrSvgBaseProps, ImageOrSvgProps } from './ImageOrSvg.types';

// Match only extensions in the path, not the hostname, query, or fragment.
const RASTER_URL =
  /^https?:\/\/[^/?#]+\/[^?#]*\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/iu;

const FORMAT_REQUEST_TIMEOUT_MS = 5_000;
const SVG_CONTENT_TYPE = /^image\/svg\+xml(?:\s*;|$)/iu;

type Format = 'image' | 'svg' | 'missing' | 'unknown';
type FormatResult = Format | { xml: string } | { dataUri: string };
type FormatMethod = 'HEAD' | 'GET';
type PendingFormat = { method: FormatMethod; result: Promise<FormatResult> };
type RasterProps = ImageOrSvgBaseProps & { src: number | { uri?: string } };

// Keep the classification for the session, not downloaded image bodies.
const formatByUri = new Map<string, Format | PendingFormat>();

const readImageDataUri = async (blob: Blob): Promise<string> => {
  try {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      // A successful readAsDataURL always returns a string.
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Could not read the icon body'));
      reader.readAsDataURL(blob);
    });
  } finally {
    // React Native blobs can release their native storage explicitly.
    (blob as Blob & { close?: () => void }).close?.();
  }
};

const requestFormat = async (
  uri: string,
  method: FormatMethod,
  signal: AbortSignal,
): Promise<FormatResult> => {
  const response = await fetch(uri, { method, signal });
  if (response.status === 404) {
    // A HEAD response alone does not rule out a successful image load.
    return method === 'GET' ? 'missing' : 'image';
  }
  if (!response.ok) {
    return 'unknown';
  }
  const isSvg = SVG_CONTENT_TYPE.test(
    response.headers.get('Content-Type') ?? '',
  );
  if (method === 'HEAD') {
    return isSvg ? 'svg' : 'image';
  }
  return isSvg
    ? { xml: await response.text() }
    : { dataUri: await readImageDataUri(await response.blob()) };
};

const checkFormat = async (
  uri: string,
  method: FormatMethod,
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

const lookupFormat = (
  uri: string,
  recoverOnMount: boolean,
): Format | Promise<FormatResult> => {
  const cached = formatByUri.get(uri);
  if (typeof cached === 'object') {
    return cached.result;
  }
  if (cached !== undefined && (cached !== 'unknown' || !recoverOnMount)) {
    return cached;
  }

  // After an inconclusive HEAD, inspect the actual response on a later mount.
  // Never send a second HEAD, and let concurrent mounts share the recovery GET.
  const method = cached === undefined ? 'HEAD' : 'GET';
  const result = checkFormat(uri, method).then((resolved) => {
    let format: Format;
    if (typeof resolved === 'string') {
      format = resolved;
    } else {
      format = 'xml' in resolved ? 'svg' : 'image';
    }
    formatByUri.set(uri, format);
    return resolved;
  });
  formatByUri.set(uri, { method, result });
  return result;
};

const RasterImage = ({
  src,
  width,
  height,
  onImageLoad,
  onImageError,
  style,
  imageProps,
  onPendingError,
}: RasterProps & { onPendingError?: (event: ImageErrorEventData) => void }) => (
  <Image
    source={src}
    // React Native's DimensionValue does not model all supported string widths.
    style={[{ width, height }, style] as StyleProp<ImageStyle>}
    contentFit="contain"
    onLoad={onImageLoad}
    {...imageProps}
    onError={onPendingError ?? imageProps?.onError ?? onImageError}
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

const ProbedImage = ({
  uri,
  src,
  ...props
}: ImageOrSvgBaseProps & { uri: string; src: { uri?: string } }) => {
  const [recoverOnMount] = useState(() => {
    const cached = formatByUri.get(uri);
    return (
      cached === 'unknown' ||
      (typeof cached === 'object' && cached.method === 'GET')
    );
  });
  const [format, setFormat] = useState<FormatResult | undefined>(() => {
    const cached = formatByUri.get(uri);
    return typeof cached === 'string' && cached !== 'unknown'
      ? cached
      : undefined;
  });
  const pendingError = useRef<ImageErrorEventData | undefined>(undefined);
  const reportedMissing = useRef(false);
  const reportImageError = props.imageProps?.onError ?? props.onImageError;
  const onLoadEnd = props.imageProps?.onLoadEnd;

  useEffect(() => {
    const result = lookupFormat(uri, recoverOnMount);
    if (typeof result === 'string') {
      setFormat(result);
      return undefined;
    }

    let active = true;
    // eslint-disable-next-line no-void -- Format failures resolve to 'unknown'.
    void result.then((resolved) => {
      if (active) {
        setFormat(resolved);
      }
      return undefined;
    });
    return () => {
      active = false;
    };
  }, [uri, recoverOnMount]);

  useEffect(() => {
    if (format === undefined) {
      return;
    }
    const error = pendingError.current;
    pendingError.current = undefined;
    if (format === 'missing' && !reportedMissing.current) {
      reportedMissing.current = true;
      reportImageError?.({ error: 'Image request failed (404)' });
      onLoadEnd?.();
    }
    if (error && (format === 'image' || format === 'unknown')) {
      reportImageError?.(error);
    }
  }, [format, reportImageError, onLoadEnd]);

  if (format === 'missing' || (format === undefined && recoverOnMount)) {
    // The recovery GET supplies the body; do not start a second download.
    return null;
  }
  if (typeof format === 'object') {
    return 'xml' in format ? (
      <RemoteSvg uri={uri} xml={format.xml} {...props} />
    ) : (
      <RasterImage {...props} src={{ ...src, uri: format.dataUri }} />
    );
  }
  return format === 'svg' ? (
    <RemoteSvg uri={uri} {...props} />
  ) : (
    <RasterImage
      {...props}
      src={src}
      onPendingError={
        format === undefined
          ? (error) => {
              // A native decode can fail before HEAD identifies a valid SVG.
              pendingError.current = error;
            }
          : undefined
      }
    />
  );
};

export const ImageOrSvg = (props: ImageOrSvgProps) => {
  const { src, width, height, svgProps } = props;
  if (typeof src === 'function') {
    const LocalSvg = src;
    return <LocalSvg width={width} height={height} {...svgProps} />;
  }

  if (typeof src === 'number') {
    return <RasterImage {...props} src={src} />;
  }
  const { uri } = src;
  // A URL-only classification must not be used for a custom request.
  if ('headers' in src && src.headers) {
    return <RasterImage {...props} src={src} />;
  }
  if (uri && /^data:image\/svg\+xml/iu.test(uri)) {
    return <RemoteSvg key={uri} uri={uri} {...props} />;
  }
  if (uri && !/^data:/iu.test(uri) && !RASTER_URL.test(uri)) {
    return <ProbedImage key={uri} uri={uri} {...props} src={src} />;
  }
  return <RasterImage {...props} src={src} />;
};
