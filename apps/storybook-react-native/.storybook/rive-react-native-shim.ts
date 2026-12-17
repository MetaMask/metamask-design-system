/**
 * Storybook web shim for @rive-app/react-native backed by @rive-app/canvas.
 *
 * @rive-app/react-native depends on react-native-nitro-modules, which targets
 * native iOS/Android runtimes and cannot be bundled by Vite for web Storybook.
 * This shim bridges the @rive-app/react-native hooks and RiveView component to
 * @rive-app/canvas so .riv animations render and play in browser Storybook.
 */
import {
  Alignment as CanvasAlignment,
  Fit as CanvasFit,
  Layout,
  Rive,
} from '@rive-app/canvas';
import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

export const Alignment = {
  Center: CanvasAlignment.Center,
} as const;

export const Fit = {
  Contain: CanvasFit.Contain,
} as const;

type ShimRiveFile = {
  src: string;
};

type ShimBooleanProp = {
  set: (value: boolean) => void;
};

type ShimNumberProp = {
  set: (value: number) => void;
};

class ShimViewModelInstance {
  private rive: Rive | null = null;
  private pendingBooleans = new Map<string, boolean>();
  private pendingNumbers = new Map<string, number>();

  attachRive(rive: Rive | null): void {
    this.rive = rive;
    if (!rive?.viewModelInstance) {
      return;
    }

    for (const [path, value] of this.pendingBooleans) {
      const prop = rive.viewModelInstance.boolean(path);
      if (prop) {
        prop.value = value;
      }
    }
    for (const [path, value] of this.pendingNumbers) {
      const prop = rive.viewModelInstance.number(path);
      if (prop) {
        prop.value = value;
      }
    }
  }

  booleanProperty(path: string): ShimBooleanProp {
    return {
      set: (value: boolean) => {
        this.pendingBooleans.set(path, value);
        const prop = this.rive?.viewModelInstance?.boolean(path);
        if (prop) {
          prop.value = value;
        }
      },
    };
  }

  numberProperty(path: string): ShimNumberProp {
    return {
      set: (value: number) => {
        this.pendingNumbers.set(path, value);
        const prop = this.rive?.viewModelInstance?.number(path);
        if (prop) {
          prop.value = value;
        }
      },
    };
  }
}

type RiveViewProps = {
  file?: ShimRiveFile;
  artboardName?: string;
  stateMachineName?: string;
  dataBind?: ShimViewModelInstance;
  autoPlay?: boolean;
  fit?: CanvasFit;
  alignment?: CanvasAlignment;
  style?: unknown;
  onError?: (error: { message: string; type: number }) => void;
  testID?: string;
};

export const RiveView = ({
  file,
  artboardName,
  stateMachineName,
  dataBind,
  autoPlay = true,
  fit = CanvasFit.Contain,
  alignment = CanvasAlignment.Center,
  style,
  onError,
  testID,
}: RiveViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flatStyle = StyleSheet.flatten(style) as
    | { width?: number; height?: number }
    | undefined;
  const width = flatStyle?.width ?? 48;
  const height = flatStyle?.height ?? 48;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !file?.src) {
      return undefined;
    }

    let disposed = false;
    const rive = new Rive({
      canvas,
      src: file.src,
      artboard: artboardName,
      stateMachine: stateMachineName,
      autoplay: autoPlay,
      autoBind: true,
      layout: new Layout({ fit, alignment }),
      onLoad: () => {
        if (disposed) {
          return;
        }
        rive.resizeDrawingSurfaceToCanvas();
        dataBind?.attachRive(rive);
      },
      onLoadError: () => {
        if (!disposed) {
          onError?.({ message: 'Failed to load Rive animation', type: 0 });
        }
      },
    });

    return () => {
      disposed = true;
      dataBind?.attachRive(null);
      rive.cleanup();
    };
  }, [
    alignment,
    artboardName,
    autoPlay,
    dataBind,
    file?.src,
    fit,
    onError,
    stateMachineName,
  ]);

  return React.createElement(
    View,
    { testID, style: [{ width, height }, flatStyle] },
    React.createElement('canvas', {
      ref: canvasRef,
      width: width * 2,
      height: height * 2,
      style: { width, height, display: 'block' },
    }),
  );
};

export function useRive() {
  const ref = useRef({ play: () => undefined });
  return {
    riveViewRef: ref.current,
    setHybridRef: () => undefined,
  };
}

function resolveRiveSrc(source: unknown): string | null {
  if (typeof source === 'string' && source.length > 0) {
    return source;
  }
  if (
    source &&
    typeof source === 'object' &&
    'uri' in source &&
    typeof (source as { uri?: unknown }).uri === 'string'
  ) {
    return (source as { uri: string }).uri;
  }
  return null;
}

export function useRiveFile(source: unknown) {
  const src = resolveRiveSrc(source);
  const riveFile = useMemo(() => (src ? { src } : null), [src]);

  return {
    riveFile,
    isLoading: false,
    error: src ? null : new Error('No Rive file input provided.'),
  };
}

export function useViewModelInstance(riveFile: ShimRiveFile | null) {
  const instance = useMemo(
    () => (riveFile ? new ShimViewModelInstance() : null),
    [riveFile],
  );

  return {
    instance,
    error: null,
  };
}
