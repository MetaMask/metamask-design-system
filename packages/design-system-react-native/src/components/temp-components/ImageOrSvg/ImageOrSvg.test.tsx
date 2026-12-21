import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';
import type { SvgProps, UriProps, XmlProps } from 'react-native-svg';

import { ImageOrSvg } from './ImageOrSvg';

jest.mock('react-native-svg', () => {
  const { createElement } = jest.requireActual<typeof React>('react');
  return {
    SvgFromXml: (props: XmlProps) => createElement('SvgFromXml', props),
    SvgUri: (props: UriProps) => createElement('SvgUri', props),
  };
});

const DummyLocalSvg = ({ testID }: SvgProps) => <View testID={testID} />;

const pngResponse = () => ({
  ok: true,
  headers: { get: jest.fn(() => 'image/png') },
});
const svgResponse = () => ({
  ok: true,
  headers: { get: jest.fn(() => 'image/svg+xml') },
});

const rasterDataUri = 'data:image/png;base64,iVBORw0KGgo=';

describe('ImageOrSvg Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock) = jest.fn();
  });

  it('renders a local bitmap image (src as number) as <Image>', () => {
    const { getByTestId } = render(
      <ImageOrSvg src={1} imageProps={{ testID: 'localImage' }} />,
    );
    const element = getByTestId('localImage');
    expect(element.props.source).toBe(1);
    expect(element.type).toBe('Image');
    expect(element.props.contentFit).toBe('contain');
  });

  it.each(['png', 'JPG', 'jpeg', 'webp', 'gif'])(
    'renders a remote %s image without HEAD',
    (extension) => {
      const remoteSrc = {
        uri: `https://example.com/photo.${extension}?version=2#icon`,
      };
      const { getByTestId } = render(
        <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'remoteImage' }} />,
      );

      expect(getByTestId('remoteImage').props.source).toStrictEqual(remoteSrc);
      expect(global.fetch).not.toHaveBeenCalled();
    },
  );

  it('preserves headers and the cache key for a remote image source', () => {
    const remoteSrc = {
      uri: 'https://example.com/photo.png',
      headers: { Accept: 'image/png' },
      cacheKey: 'account-photo',
    };

    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'remoteImage' }} />,
    );

    expect(getByTestId('remoteImage').props.source).toStrictEqual(remoteSrc);
  });

  it('keeps custom requests out of the URL-only format cache', async () => {
    const uri = 'https://example.com/negotiated-icon';
    (global.fetch as jest.Mock).mockResolvedValueOnce(svgResponse());
    const plain = render(
      <ImageOrSvg src={{ uri }} svgProps={{ testID: 'publicSvg' }} />,
    );
    await plain.findByTestId('publicSvg');

    const restricted = {
      uri,
      headers: { Accept: 'image/png' },
      cacheKey: 'restricted-icon',
    };
    const { getByTestId, queryByTestId } = render(
      <ImageOrSvg
        src={restricted}
        imageProps={{ testID: 'restrictedIcon' }}
        svgProps={{ testID: 'unexpectedSvg' }}
      />,
    );

    expect(getByTestId('restrictedIcon').props.source).toBe(restricted);
    expect(queryByTestId('unexpectedSvg')).toBeNull();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('renders a remote image as <Image> when HEAD returns non-SVG content and no header', async () => {
    const fakeResponse = { ok: true, headers: { get: jest.fn(() => null) } };
    (global.fetch as jest.Mock).mockResolvedValue(fakeResponse);

    const remoteSrc = { uri: 'https://example.com/image-without-content-type' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'noHeaderImage' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('noHeaderImage').type).toBe('Image');
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('loads an extensionless image before HEAD resolves and reports a deferred decode error once', async () => {
    let resolveHead!: (value: { ok: boolean; headers: Headers }) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveHead = resolve;
      }),
    );
    const src = { uri: 'https://example.com/slow-raster' };
    const onError = jest.fn();
    const onImageError = jest.fn();
    const onLoadEnd = jest.fn();
    const { getByTestId } = render(
      <ImageOrSvg
        src={src}
        onImageError={onImageError}
        imageProps={{ testID: 'slowRaster', onError, onLoadEnd }}
      />,
    );

    const image = getByTestId('slowRaster');
    expect(image.props.source).toBe(src);
    const error = { error: 'Decode failed' };
    fireEvent(image, 'error', error);
    fireEvent(image, 'loadEnd');
    expect(onError).not.toHaveBeenCalled();
    expect(onLoadEnd).not.toHaveBeenCalled();

    await act(async () => {
      resolveHead({
        ok: true,
        headers: new Headers({ 'Content-Type': 'image/png' }),
      });
    });

    expect(getByTestId('slowRaster')).toBe(image);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(error);
    expect(onLoadEnd).toHaveBeenCalledTimes(1);
    expect(onError.mock.invocationCallOrder[0]).toBeLessThan(
      onLoadEnd.mock.invocationCallOrder[0],
    );
    expect(onImageError).not.toHaveBeenCalled();
  });

  it('does not report a native image error when HEAD identifies an SVG', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(svgResponse());
    const onImageError = jest.fn();
    const onLoadEnd = jest.fn();
    const { findByTestId, getByTestId } = render(
      <ImageOrSvg
        src={{ uri: 'https://example.com/decode-as-svg' }}
        imageProps={{ testID: 'initialImage', onLoadEnd }}
        svgProps={{ testID: 'identifiedSvg' }}
        onImageError={onImageError}
      />,
    );

    const initialImage = getByTestId('initialImage');
    fireEvent(initialImage, 'error', { error: 'Decode failed' });
    fireEvent(initialImage, 'loadEnd');

    expect((await findByTestId('identifiedSvg')).type).toBe('SvgUri');
    expect(onImageError).not.toHaveBeenCalled();
    expect(onLoadEnd).not.toHaveBeenCalled();
  });

  it('reports a successful image load without waiting for HEAD', async () => {
    let finishHead!: (response: { ok: boolean; headers: Headers }) => void;
    (global.fetch as jest.Mock).mockReturnValueOnce(
      new Promise((resolve) => {
        finishHead = resolve;
      }),
    );
    const onLoad = jest.fn();
    const onLoadEnd = jest.fn();
    const { getByTestId } = render(
      <ImageOrSvg
        src={{ uri: 'https://example.com/fast-native-image' }}
        imageProps={{ testID: 'fastImage', onLoad, onLoadEnd }}
      />,
    );

    const image = getByTestId('fastImage');
    fireEvent(image, 'load', { source: { width: 32, height: 32 } });
    fireEvent(image, 'loadEnd');

    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onLoadEnd).toHaveBeenCalledTimes(1);
    await act(async () => {
      finishHead({
        ok: true,
        headers: new Headers({ 'Content-Type': 'image/png' }),
      });
    });
    expect(onLoadEnd).toHaveBeenCalledTimes(1);
  });

  it('renders a remote image as <SvgUri> when HEAD returns SVG content', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());

    const remoteSvgSrc = { uri: 'https://example.com/logo.svg?name=photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSvgSrc} svgProps={{ testID: 'remoteSvg' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('remoteSvg').type).toBe('SvgUri');
    });
    expect(global.fetch).toHaveBeenCalledWith(
      remoteSvgSrc.uri,
      expect.objectContaining({ method: 'HEAD' }),
    );
  });

  it('renders a remote SVG from a data URI without calling HEAD', async () => {
    (global.fetch as jest.Mock).mockReset();
    const dataSvgUri =
      'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==';
    const remoteDataSrc = { uri: dataSvgUri };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteDataSrc} svgProps={{ testID: 'dataSvg' }} />,
    );

    expect(getByTestId('dataSvg').type).toBe('SvgUri');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('renders a remote image from a non-SVG data URI without calling HEAD', () => {
    (global.fetch as jest.Mock).mockReset();
    const remoteDataSrc = {
      uri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteDataSrc} imageProps={{ testID: 'dataPng' }} />,
    );

    expect(getByTestId('dataPng').type).toBe('Image');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('renders a local SVG component correctly', () => {
    const { getByTestId } = render(
      <ImageOrSvg
        src={DummyLocalSvg}
        svgProps={{ testID: 'localSvgRendered' }} // use testID here
        width={200}
        height={200}
      />,
    );
    const svgElement = getByTestId('localSvgRendered');
    expect(svgElement).toBeOnTheScreen();
  });

  it('calls onImageLoad callback when <Image> loads', async () => {
    const onImageLoad = jest.fn();
    const remoteSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg
        src={remoteSrc}
        imageProps={{ testID: 'loadImage' }}
        onImageLoad={onImageLoad}
      />,
    );

    await waitFor(() => {
      expect(getByTestId('loadImage').type).toBe('Image');
    });

    const imageElement = getByTestId('loadImage');
    imageElement.props.onLoad({ nativeEvent: { source: remoteSrc } });
    expect(onImageLoad).toHaveBeenCalled();
  });

  it('calls onImageError callback when <Image> errors', async () => {
    const onImageError = jest.fn();
    const remoteSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg
        src={remoteSrc}
        imageProps={{ testID: 'errorImage' }}
        onImageError={onImageError}
      />,
    );

    await waitFor(() => {
      expect(getByTestId('errorImage').type).toBe('Image');
    });

    const imageElement = getByTestId('errorImage');
    const errorEvent = { nativeEvent: { error: 'Load error' } };
    imageElement.props.onError(errorEvent);
    expect(onImageError).toHaveBeenCalledWith(errorEvent);
  });

  it('calls onSvgError callback when <SvgUri> errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());
    const onSvgError = jest.fn();
    const remoteSvgSrc = { uri: 'https://example.com/broken-logo.svg' };
    const { getByTestId } = render(
      <ImageOrSvg
        src={remoteSvgSrc}
        svgProps={{ testID: 'svgError' }}
        onSvgError={onSvgError}
      />,
    );

    await waitFor(() => {
      expect(getByTestId('svgError').type).toBe('SvgUri');
    });

    const svgElement = getByTestId('svgError');
    const error = new Error('SVG load error');
    svgElement.props.onError(error);
    expect(onSvgError).toHaveBeenCalledWith(error);
  });

  it.each([
    ['a network error', () => Promise.reject(new Error('Offline'))],
    ['a 503 response', () => Promise.resolve({ ok: false, status: 503 })],
  ] as const)('recovers an SVG on remount after %s', async (failure, head) => {
    const src = {
      uri: `https://example.com/recover-${encodeURIComponent(failure)}`,
    };
    const xml = '<svg xmlns="http://www.w3.org/2000/svg" />';
    (global.fetch as jest.Mock)
      .mockImplementationOnce(head)
      .mockResolvedValueOnce({
        ...svgResponse(),
        text: async () => xml,
      });

    const first = render(
      <ImageOrSvg src={src} imageProps={{ testID: 'imageFallback' }} />,
    );
    await act(async () => undefined);
    expect(first.getByTestId('imageFallback').type).toBe('Image');
    first.unmount();

    const second = render(
      <ImageOrSvg
        src={src}
        svgProps={{ testID: 'recoveredSvg', fill: 'red' }}
      />,
    );
    const concurrent = render(
      <ImageOrSvg src={src} svgProps={{ testID: 'concurrentSvg' }} />,
    );

    const recovered = await second.findByTestId('recoveredSvg');
    expect(recovered.type).toBe('SvgFromXml');
    expect(recovered.props).toMatchObject({ xml, fill: 'red' });
    expect(concurrent.getByTestId('concurrentSvg').props.xml).toBe(xml);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenNthCalledWith(
      1,
      src.uri,
      expect.objectContaining({ method: 'HEAD' }),
    );
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      src.uri,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('aborts a stalled HEAD and does not let its late response replace the recovery result', async () => {
    jest.useFakeTimers();
    try {
      const src = { uri: 'https://example.com/stalled-head' };
      let resolveHead!: (value: { ok: boolean; headers: Headers }) => void;
      (global.fetch as jest.Mock)
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveHead = resolve;
            }),
        )
        .mockResolvedValueOnce({ ok: false, status: 404 });
      const first = render(
        <ImageOrSvg src={src} imageProps={{ testID: 'firstImage' }} />,
      );

      await act(async () => {
        jest.advanceTimersByTime(5_000);
      });

      const [, headOptions] = (global.fetch as jest.Mock).mock.calls[0];
      expect(headOptions.signal.aborted).toBe(true);
      expect(first.getByTestId('firstImage').type).toBe('Image');
      first.unmount();

      const onMissing = jest.fn();
      const second = render(
        <ImageOrSvg
          src={src}
          imageProps={{ testID: 'recoveredImage', onError: onMissing }}
        />,
      );
      await waitFor(() => expect(onMissing).toHaveBeenCalledTimes(1));
      expect(second.queryByTestId('recoveredImage')).toBeNull();
      await act(async () => {
        resolveHead({
          ok: true,
          headers: new Headers({ 'Content-Type': 'image/svg+xml' }),
        });
      });
      second.unmount();

      const onCachedMissing = jest.fn();
      const third = render(
        <ImageOrSvg
          src={src}
          imageProps={{ testID: 'cachedImage' }}
          onImageError={onCachedMissing}
        />,
      );
      expect(third.queryByTestId('cachedImage')).toBeNull();
      expect(onCachedMissing).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenNthCalledWith(
        2,
        src.uri,
        expect.objectContaining({ method: 'GET' }),
      );
      expect(global.fetch).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('reports a shared recovery 404 once per mount without starting a native image request', async () => {
    const src = { uri: 'https://example.com/missing-on-recovery' };
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: false, status: 404 });
    const first = render(<ImageOrSvg src={src} />);
    await act(async () => undefined);
    first.unmount();

    const onError = jest.fn();
    const onImageError = jest.fn();
    const onLoadEnd = jest.fn();
    const remount = render(
      <ImageOrSvg
        src={src}
        onImageError={onImageError}
        imageProps={{ testID: 'missingImage', onError, onLoadEnd }}
      />,
    );
    const concurrentError = jest.fn();
    const concurrent = render(
      <ImageOrSvg
        src={src}
        onImageError={concurrentError}
        imageProps={{ testID: 'concurrentImage' }}
      />,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError).toHaveBeenCalledWith({
      error: 'Image request failed (404)',
    });
    expect(onLoadEnd).toHaveBeenCalledTimes(1);
    expect(onImageError).not.toHaveBeenCalled();
    expect(concurrentError).toHaveBeenCalledTimes(1);
    expect(remount.queryByTestId('missingImage')).toBeNull();
    expect(concurrent.queryByTestId('concurrentImage')).toBeNull();

    const nextError = jest.fn();
    remount.rerender(
      <ImageOrSvg src={src} imageProps={{ onError: nextError }} />,
    );
    expect(nextError).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      src.uri,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('reports a failed recovery once and retries the GET only on remount', async () => {
    const src = { uri: 'https://example.com/transient-recovery' };
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({
        ...svgResponse(),
        text: async () => '<svg xmlns="http://www.w3.org/2000/svg" />',
      });
    const first = render(<ImageOrSvg src={src} />);
    await act(async () => undefined);
    first.unmount();

    const onError = jest.fn();
    const onLoadEnd = jest.fn();
    const recovery = render(
      <ImageOrSvg
        src={src}
        imageProps={{ testID: 'unwantedImage', onError, onLoadEnd }}
      />,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onLoadEnd).toHaveBeenCalledTimes(1);
    expect(onError.mock.invocationCallOrder[0]).toBeLessThan(
      onLoadEnd.mock.invocationCallOrder[0],
    );
    expect(recovery.queryByTestId('unwantedImage')).toBeNull();
    expect(global.fetch).toHaveBeenCalledTimes(2);
    recovery.unmount();

    const retry = render(
      <ImageOrSvg src={src} svgProps={{ testID: 'retriedSvg' }} />,
    );
    expect(await retry.findByTestId('retriedSvg')).toBeOnTheScreen();
    expect(
      (global.fetch as jest.Mock).mock.calls.map(([, init]) => init.method),
    ).toStrictEqual(['HEAD', 'GET', 'GET']);
  });

  it('shares the raster recovery download without giving the renderer a remote URL', async () => {
    const src = {
      uri: 'https://example.com/recovered-raster',
      cacheKey: 'asset',
    };
    const blob = new Blob();
    const readAsDataURL = jest.fn();
    const reader = {
      result: rasterDataUri,
      readAsDataURL,
      onload: () => undefined as void,
    };
    const originalReader = global.FileReader;
    global.FileReader = jest.fn(() => reader) as unknown as typeof FileReader;

    try {
      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValueOnce({ ...pngResponse(), blob: async () => blob });
      const first = render(<ImageOrSvg src={src} />);
      await act(async () => undefined);
      first.unmount();

      const onLoad = jest.fn();
      const onError = jest.fn();
      const recovery = render(
        <ImageOrSvg src={src} imageProps={{ testID: 'recovery', onLoad }} />,
      );
      const concurrent = render(
        <ImageOrSvg
          src={src}
          imageProps={{ testID: 'concurrentRecovery', onError }}
        />,
      );
      expect(recovery.queryByTestId('recovery')).toBeNull();
      expect(concurrent.queryByTestId('concurrentRecovery')).toBeNull();

      await act(async () => undefined);
      expect(readAsDataURL).toHaveBeenCalledTimes(1);
      expect(readAsDataURL).toHaveBeenCalledWith(blob);
      await act(async () => reader.onload());

      const source = { ...src, uri: rasterDataUri };
      expect(recovery.getByTestId('recovery').props.source).toStrictEqual(
        source,
      );
      expect(
        concurrent.getByTestId('concurrentRecovery').props.source,
      ).toStrictEqual(source);
      const loadEvent = {
        source: {
          url: rasterDataUri,
          width: 32,
          height: 32,
          mediaType: 'image/png',
        },
        cacheType: 'none',
      };
      await act(async () =>
        recovery.getByTestId('recovery').props.onLoad(loadEvent),
      );
      fireEvent(concurrent.getByTestId('concurrentRecovery'), 'error', {
        error: `Decode failed for ${rasterDataUri}`,
      });
      expect(onLoad).toHaveBeenCalledWith({
        ...loadEvent,
        source: { ...loadEvent.source, url: src.uri },
      });
      expect(onError).toHaveBeenCalledWith({
        error: 'Could not decode the recovered image',
      });
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(global.fetch).toHaveBeenNthCalledWith(
        2,
        src.uri,
        expect.objectContaining({ method: 'GET' }),
      );
    } finally {
      global.FileReader = originalReader;
    }
  });

  it('reports a recovery error when the downloaded body cannot be read', async () => {
    const src = { uri: 'https://example.com/unreadable-recovery' };
    const close = jest.fn();
    const reader = {
      error: new Error('Read failed'),
      readAsDataURL: () => reader.onerror(),
      onerror: () => undefined as void,
    };
    const originalReader = global.FileReader;
    global.FileReader = jest.fn(() => reader) as unknown as typeof FileReader;

    try {
      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValueOnce({
          ...pngResponse(),
          blob: async () => ({ close }),
        });
      const first = render(<ImageOrSvg src={src} />);
      await act(async () => undefined);
      first.unmount();

      const onImageError = jest.fn();
      const recovery = render(
        <ImageOrSvg
          src={src}
          onImageError={onImageError}
          imageProps={{ testID: 'nativeFallback' }}
        />,
      );
      await waitFor(() => expect(onImageError).toHaveBeenCalledTimes(1));
      expect(recovery.queryByTestId('nativeFallback')).toBeNull();
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      global.FileReader = originalReader;
    }
  });

  it('renders <Image> when remote src.uri is empty', () => {
    const remoteSrc = { uri: '' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'emptyUri' }} />,
    );

    expect(getByTestId('emptyUri').type).toBe('Image');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('does not refetch when rerendered with the same uri', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(pngResponse());
    const remoteSrc = { uri: 'https://example.com/stable-image' };
    const { getByTestId, rerender } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'sameUri' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('sameUri').type).toBe('Image');
    });

    rerender(
      <ImageOrSvg src={{ ...remoteSrc }} imageProps={{ testID: 'sameUri' }} />,
    );

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('ignores a HEAD response for a previous uri', async () => {
    const resolvers: Record<string, (value: unknown) => void> = {};
    (global.fetch as jest.Mock).mockImplementation(
      (uri: string) =>
        new Promise((resolve) => {
          resolvers[uri] = resolve;
        }),
    );
    const firstSrc = { uri: 'https://example.com/first.svg' };
    const secondSrc = { uri: 'https://example.com/second-image' };
    const { getByTestId, rerender } = render(
      <ImageOrSvg
        src={firstSrc}
        svgProps={{ testID: 'ordered' }}
        imageProps={{ testID: 'ordered' }}
      />,
    );

    rerender(
      <ImageOrSvg
        src={secondSrc}
        svgProps={{ testID: 'ordered' }}
        imageProps={{ testID: 'ordered' }}
      />,
    );

    await act(async () => {
      resolvers[secondSrc.uri](pngResponse());
    });
    expect(getByTestId('ordered').type).toBe('Image');

    await act(async () => {
      resolvers[firstSrc.uri](svgResponse());
    });
    expect(getByTestId('ordered').type).toBe('Image');
  });

  it('shares one HEAD when sibling icons mount in the same commit', async () => {
    const src = { uri: 'https://example.com/sibling-icons' };
    (global.fetch as jest.Mock).mockResolvedValueOnce(svgResponse());

    const { findByTestId } = render(
      <>
        <ImageOrSvg src={src} svgProps={{ testID: 'firstSvg' }} />
        <ImageOrSvg src={src} svgProps={{ testID: 'secondSvg' }} />
      </>,
    );

    expect(await findByTestId('firstSvg')).toBeOnTheScreen();
    expect(await findByTestId('secondSvg')).toBeOnTheScreen();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps a shared check active when one instance unmounts', async () => {
    const src = { uri: 'https://example.com/shared-svg' };
    let resolveHead!: (response: { ok: boolean; headers: Headers }) => void;
    (global.fetch as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveHead = resolve;
      }),
    );
    const first = render(<ImageOrSvg src={src} />);
    const second = render(
      <ImageOrSvg src={src} svgProps={{ testID: 'sharedSvg' }} />,
    );

    first.unmount();
    await act(async () => {
      resolveHead({
        ok: true,
        headers: new Headers({ 'Content-Type': 'image/svg+xml' }),
      });
    });

    expect(second.getByTestId('sharedSvg').type).toBe('SvgUri');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('reuses the SVG classification when an icon remounts', async () => {
    const src = { uri: 'https://example.com/remounted-svg' };
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());
    const first = render(
      <ImageOrSvg src={src} svgProps={{ testID: 'cachedSvg' }} />,
    );
    await first.findByTestId('cachedSvg');
    first.unmount();

    const second = render(
      <ImageOrSvg src={src} svgProps={{ testID: 'cachedSvg' }} />,
    );

    expect(second.getByTestId('cachedSvg').type).toBe('SvgUri');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('does not recheck a missing icon on a later mount', async () => {
    const src = { uri: 'https://example.com/missing-icon' };
    (global.fetch as jest.Mock).mockResolvedValue({
      ...svgResponse(),
      ok: false,
      status: 404,
    });
    const first = render(<ImageOrSvg src={src} />);
    await act(async () => {
      first.unmount();
    });

    const second = render(
      <ImageOrSvg src={src} imageProps={{ testID: 'missingIcon' }} />,
    );

    expect(second.getByTestId('missingIcon').type).toBe('Image');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('evicts the oldest cached format classification when capacity is exceeded', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());

    const oldestUri = 'https://example.com/eviction-test-0';
    const recentUri = 'https://example.com/eviction-test-500';

    const oldestFirst = render(
      <ImageOrSvg src={{ uri: oldestUri }} svgProps={{ testID: 'oldest' }} />,
    );
    await oldestFirst.findByTestId('oldest');
    oldestFirst.unmount();

    // Fill the cache past its 500-entry bound to evict oldestUri.
    const filler = render(
      <ImageOrSvg src={{ uri: 'https://example.com/eviction-test-1' }} />,
    );
    for (let index = 2; index <= 500; index += 1) {
      filler.rerender(
        <ImageOrSvg
          src={{ uri: `https://example.com/eviction-test-${index}` }}
        />,
      );
    }
    await act(async () => {
      await Promise.resolve();
    });
    filler.unmount();

    const callsAfterFill = (global.fetch as jest.Mock).mock.calls.length;

    // The newest entry is still cached and does not trigger a new HEAD request.
    const recentRemount = render(
      <ImageOrSvg src={{ uri: recentUri }} svgProps={{ testID: 'recent' }} />,
    );
    expect(recentRemount.getByTestId('recent').type).toBe('SvgUri');
    expect(global.fetch).toHaveBeenCalledTimes(callsAfterFill);
    recentRemount.unmount();

    // The oldest entry was evicted and triggers a fresh HEAD request.
    const oldestRemount = render(
      <ImageOrSvg
        src={{ uri: oldestUri }}
        svgProps={{ testID: 'oldestAgain' }}
      />,
    );
    await oldestRemount.findByTestId('oldestAgain');
    expect(global.fetch).toHaveBeenCalledTimes(callsAfterFill + 1);
  });
});
