import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { Image } from 'expo-image';
import type { ImageErrorEventData, ImageLoadEventData } from 'expo-image';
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
  className,
  style,
  imageProps,
  onPendingError,
  recoveredUrl,
}: RasterProps & {
  onPendingError?: (event: ImageErrorEventData) => void;
  recoveredUrl?: string;
}) => {
  const tw = useTailwind();
  const onError = imageProps?.onError ?? onImageError;
  const onLoad = imageProps?.onLoad ?? onImageLoad;
  return (
    <Image
      source={src}
      // React Native's DimensionValue does not model all supported string widths.
      style={
        [{ width, height }, tw.style(className), style] as StyleProp<ImageStyle>
      }
      contentFit="contain"
      {...imageProps}
      onLoad={
        recoveredUrl
          ? (event: ImageLoadEventData) => {
              // Preserve the original URL rather than exposing the data URI.
              onLoad?.({
                ...event,
                source: { ...event.source, url: recoveredUrl },
              });
            }
          : onLoad
      }
      onError={
        recoveredUrl
          ? () => onError?.({ error: 'Could not decode the recovered image' })
          : (onPendingError ?? onError)
      }
    />
  );
};

const RemoteSvg = ({
  uri,
  xml,
  width,
  height,
  className,
  style,
  onSvgError,
  svgProps,
}: ImageOrSvgBaseProps & { uri: string; xml?: string }) => {
  const tw = useTailwind();
  const props = {
    width,
    height,
    onError: onSvgError,
    ...svgProps,
    style: [tw.style(className), style, svgProps?.style],
  };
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
  // Join the request observed on mount even if it settles before this effect.
  const [initial] = useState(() => formatByUri.get(uri));
  const recoverOnMount =
    initial === 'unknown' ||
    (typeof initial === 'object' && initial.method === 'GET');
  const [format, setFormat] = useState<FormatResult | undefined>(
    typeof initial === 'string' && initial !== 'unknown' ? initial : undefined,
  );
  const pendingError = useRef<ImageErrorEventData | undefined>(undefined);
  const reportedRecoveryError = useRef(false);
  const reportImageError = props.imageProps?.onError ?? props.onImageError;
  const onLoadEnd = props.imageProps?.onLoadEnd;
  const recoveryFailed =
    format === 'missing' || (format === 'unknown' && recoverOnMount);

  useEffect(() => {
    const result =
      typeof initial === 'object'
        ? initial.result
        : lookupFormat(uri, recoverOnMount);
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
  }, [uri, initial, recoverOnMount]);

  useEffect(() => {
    if (format === undefined) {
      return;
    }
    const error = pendingError.current;
    pendingError.current = undefined;
    if (recoveryFailed && !reportedRecoveryError.current) {
      reportedRecoveryError.current = true;
      reportImageError?.({
        error:
          format === 'missing'
            ? 'Image request failed (404)'
            : 'Image recovery failed',
      });
      onLoadEnd?.();
    } else if (error && (format === 'image' || format === 'unknown')) {
      reportImageError?.(error);
      onLoadEnd?.();
    }
  }, [format, recoveryFailed, reportImageError, onLoadEnd]);

  if (recoveryFailed || (format === undefined && recoverOnMount)) {
    // Only the shared recovery request may download the image on this mount.
    return null;
  }
  if (typeof format === 'object') {
    return 'xml' in format ? (
      <RemoteSvg uri={uri} xml={format.xml} {...props} />
    ) : (
      <RasterImage
        {...props}
        src={{ ...src, uri: format.dataUri }}
        recoveredUrl={uri}
      />
    );
  }
  if (format === 'svg') {
    return <RemoteSvg uri={uri} {...props} />;
  }
  if (format === undefined) {
    return (
      <RasterImage
        {...props}
        src={src}
        onPendingError={(error) => {
          // Expo calls onLoadEnd immediately after onError. Hold both on failure.
          pendingError.current = error;
        }}
        imageProps={{
          ...props.imageProps,
          onLoadEnd: () => {
            if (!pendingError.current) {
              onLoadEnd?.();
            }
          },
        }}
      />
    );
  }
  return <RasterImage {...props} src={src} />;
};

export const ImageOrSvg = (props: ImageOrSvgProps) => {
  const tw = useTailwind();
  const { src, width, height, className, style, svgProps } = props;
  if (typeof src === 'function') {
    const LocalSvg = src;
    return (
      <LocalSvg
        width={width}
        height={height}
        {...svgProps}
        style={[tw.style(className), style, svgProps?.style]}
      />
    );
  }

  // Native assets are numeric IDs; web bundlers may return a URL string.
  if (typeof src !== 'object') {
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
