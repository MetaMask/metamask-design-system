import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ImageOrSvg } from './ImageOrSvg';

// --- Manual mock for react-native-svg ---
jest.mock('react-native-svg', () => {
  const React = require('react');
  return {
    SvgUri: (props: any) => React.createElement('SvgUri', props, null),
  };
});

// Dummy local SVG component for testing.
const DummyLocalSvg = (props: any) => {
  return <svg data-testid="localSvg" {...props} />;
};

const pngResponse = () => ({ headers: { get: jest.fn(() => 'image/png') } });
const svgResponse = () => ({
  headers: { get: jest.fn(() => 'image/svg+xml') },
});

beforeEach(() => {
  jest.clearAllMocks();
  (global.fetch as jest.Mock) = jest.fn();
});

describe('ImageOrSvg Component', () => {
  it('renders a local bitmap image (src as number) as <Image>', () => {
    const { getByTestId } = render(
      <ImageOrSvg src={1} imageProps={{ testID: 'localImage' }} />,
    );
    const element = getByTestId('localImage');
    expect(element).toBeTruthy();
    expect(element.props.source).toBe(1);
    expect(element.type).toBe('Image');
    expect(element.props.contentFit).toBe('contain');
  });

  it('renders a remote image as <Image> when HEAD returns non-SVG content', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(pngResponse());

    const remoteSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'remoteImage' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('remoteImage').type).toBe('Image');
    });
    expect(global.fetch).toHaveBeenCalledWith(
      remoteSrc.uri,
      expect.objectContaining({ method: 'HEAD' }),
    );
  });

  it('preserves headers and the cache key for a remote image source', () => {
    (global.fetch as jest.Mock).mockResolvedValue(pngResponse());
    const remoteSrc = {
      uri: 'https://example.com/photo.png',
      headers: { Accept: 'image/png' },
      cacheKey: 'account-photo',
    };

    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'remoteImage' }} />,
    );

    expect(getByTestId('remoteImage').props.source).toEqual(remoteSrc);
  });

  it('renders a remote image as <Image> when HEAD returns non-SVG content and no header', async () => {
    const fakeResponse = { headers: { get: jest.fn(() => null) } };
    (global.fetch as jest.Mock).mockResolvedValue(fakeResponse);

    const remoteSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'noHeaderImage' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('noHeaderImage').type).toBe('Image');
    });
  });

  it('renders a remote image as <SvgUri> when HEAD returns SVG content', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());

    const remoteSvgSrc = { uri: 'https://example.com/logo.svg' };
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
    expect(svgElement).toBeTruthy();
  });

  it('calls onImageLoad callback when <Image> loads', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(pngResponse());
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
    (global.fetch as jest.Mock).mockResolvedValue(pngResponse());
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
    const remoteSvgSrc = { uri: 'https://example.com/logo.svg' };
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

  it('renders <Image> when the HEAD request fails', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));
    const remoteSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId } = render(
      <ImageOrSvg src={remoteSrc} imageProps={{ testID: 'fetchFail' }} />,
    );

    await waitFor(() => {
      expect(getByTestId('fetchFail').type).toBe('Image');
    });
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
    const remoteSrc = { uri: 'https://example.com/photo.png' };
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

  it('does not render a stale SVG while a new image uri is pending', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(svgResponse());
    const svgSrc = { uri: 'https://example.com/logo.svg' };
    const pngSrc = { uri: 'https://example.com/photo.png' };
    const { getByTestId, rerender } = render(
      <ImageOrSvg
        src={svgSrc}
        svgProps={{ testID: 'media' }}
        imageProps={{ testID: 'media' }}
      />,
    );

    await waitFor(() => {
      expect(getByTestId('media').type).toBe('SvgUri');
    });

    const pendingResponse = new Promise(() => undefined);
    (global.fetch as jest.Mock).mockReturnValue(pendingResponse);

    rerender(
      <ImageOrSvg
        src={pngSrc}
        svgProps={{ testID: 'media' }}
        imageProps={{ testID: 'media' }}
      />,
    );

    expect(getByTestId('media').type).toBe('Image');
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
    const secondSrc = { uri: 'https://example.com/second.png' };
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

  it('aborts the pending HEAD request on unmount', () => {
    (global.fetch as jest.Mock).mockImplementation(
      () => new Promise(() => undefined),
    );
    const { unmount } = render(
      <ImageOrSvg src={{ uri: 'https://example.com/logo.svg' }} />,
    );

    const [, options] = (global.fetch as jest.Mock).mock.calls[0];
    unmount();

    expect(options.signal.aborted).toBe(true);
  });
});
