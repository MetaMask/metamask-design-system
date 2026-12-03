import type { TrueSheetProps } from '@lodev09/react-native-true-sheet';
import {
  Theme,
  ThemeProvider,
  useTailwind,
} from '@metamask/design-system-twrnc-preset';
import { darkTheme, lightTheme } from '@metamask/design-tokens';
import { act, render, renderHook } from '@testing-library/react-native';
import React, { createRef } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { BottomSheet } from './BottomSheet';
import type { BottomSheetRef } from './BottomSheet.types';

const mockPresent = jest.fn();
const mockDismiss = jest.fn();
let mockSheetProps: TrueSheetProps = {};

jest.mock('@lodev09/react-native-true-sheet', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createElement, forwardRef, useImperativeHandle } = require('react');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View: MockView } = require('react-native');
  return {
    TrueSheet: forwardRef((props: TrueSheetProps, ref: unknown) => {
      mockSheetProps = props;
      useImperativeHandle(ref, () => ({
        present: mockPresent,
        dismiss: mockDismiss,
      }));
      return createElement(
        MockView,
        { testID: props.testID, style: props.style },
        props.children,
      );
    }),
  };
});

const presentSheet = () =>
  act(() => {
    mockSheetProps.onDidPresent?.({} as never);
  });

const dismissSheet = () =>
  act(() => {
    mockSheetProps.onDidDismiss?.({} as never);
  });

const flushPromises = () => act(async () => Promise.resolve());

describe('BottomSheet', () => {
  let tw: ReturnType<typeof useTailwind>;

  beforeAll(() => {
    tw = renderHook(() => useTailwind()).result.current;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockPresent.mockResolvedValue(undefined);
    mockDismiss.mockResolvedValue(undefined);
    mockSheetProps = {};
  });

  describe('rendering', () => {
    it('renders children', () => {
      const { getByTestId } = render(
        <BottomSheet>
          <View testID="child-content" />
        </BottomSheet>,
      );

      expect(getByTestId('child-content')).toBeOnTheScreen();
    });

    it('forwards testID to the sheet', () => {
      const { getByTestId } = render(<BottomSheet testID="bottom-sheet" />);

      expect(getByTestId('bottom-sheet')).toBeOnTheScreen();
    });

    it('presents the sheet on mount', () => {
      render(<BottomSheet />);

      expect(mockSheetProps.initialDetentIndex).toBe(0);
    });

    it('forwards scrollableRef to the sheet', () => {
      const scrollableRef = createRef<ScrollView>();
      render(
        <BottomSheet scrollableRef={scrollableRef}>
          <ScrollView ref={scrollableRef} />
        </BottomSheet>,
      );

      expect(mockSheetProps.scrollableRef).toBe(scrollableRef);
    });
  });

  describe('isFullscreen', () => {
    it.each([
      { isFullscreen: undefined, expected: ['auto'] },
      { isFullscreen: false, expected: ['auto'] },
      { isFullscreen: true, expected: [1] },
    ])(
      'uses $expected detents when isFullscreen is $isFullscreen',
      ({ isFullscreen, expected }) => {
        render(<BottomSheet isFullscreen={isFullscreen} />);

        expect(mockSheetProps.detents).toStrictEqual(expected);
      },
    );
  });

  describe('isInteractable', () => {
    it.each([
      { isInteractable: undefined, expected: true },
      { isInteractable: true, expected: true },
      { isInteractable: false, expected: false },
    ])(
      'sets dismissible, draggable, and grabber to $expected when isInteractable is $isInteractable',
      ({ isInteractable, expected }) => {
        render(<BottomSheet isInteractable={isInteractable} />);

        expect({
          dismissible: mockSheetProps.dismissible,
          draggable: mockSheetProps.draggable,
          grabber: mockSheetProps.grabber,
        }).toStrictEqual({
          dismissible: expected,
          draggable: expected,
          grabber: expected,
        });
      },
    );

    it('consumes the Android back press', () => {
      render(<BottomSheet isInteractable={false} />);

      const result = mockSheetProps.onBackPress?.();

      expect(result).toBe(true);
    });
  });

  describe('theme', () => {
    it.each([
      { theme: Theme.Light, colors: lightTheme.colors },
      { theme: Theme.Dark, colors: darkTheme.colors },
    ])('applies $theme theme colors to the sheet', ({ theme, colors }) => {
      render(
        <ThemeProvider theme={theme}>
          <BottomSheet />
        </ThemeProvider>,
      );

      expect({
        backgroundColor: mockSheetProps.backgroundColor,
        dimColor: mockSheetProps.dimColor,
        grabberColor: mockSheetProps.grabberOptions?.color,
      }).toStrictEqual({
        backgroundColor: colors.background.elevated1,
        dimColor: colors.overlay.default,
        grabberColor: colors.border.muted,
      });
    });
  });

  describe('surface', () => {
    it('draws the sheet surface and muted border behind the content', () => {
      render(<BottomSheet />);

      const { root } = render(mockSheetProps.background as React.ReactElement);

      expect(root).toHaveStyle(
        tw`rounded-t-[32px] border border-b-0 border-muted bg-elevated1`,
      );
    });

    describe('bottom padding', () => {
      let originalOS: typeof Platform.OS;

      beforeEach(() => {
        originalOS = Platform.OS;
      });

      afterEach(() => {
        Platform.OS = originalOS;
      });

      it('adds bottom padding on Android', () => {
        Platform.OS = 'android';

        const { getByTestId } = render(<BottomSheet testID="bottom-sheet" />);

        expect(getByTestId('bottom-sheet')).toHaveStyle(tw`pb-4`);
      });

      it('leaves bottom padding to the native safe area on iOS', () => {
        Platform.OS = 'ios';

        const { getByTestId } = render(<BottomSheet testID="bottom-sheet" />);

        expect(getByTestId('bottom-sheet')).not.toHaveStyle(tw`pb-4`);
      });
    });
  });

  describe('onOpen', () => {
    it('is called with false when the sheet presents without a pending callback', () => {
      const onOpen = jest.fn();
      render(<BottomSheet onOpen={onOpen} />);

      presentSheet();

      expect(onOpen).toHaveBeenCalledWith(false);
    });
  });

  describe('onClose', () => {
    it('is called with false when the sheet dismisses without a pending callback', () => {
      const onClose = jest.fn();
      render(<BottomSheet onClose={onClose} />);

      dismissSheet();

      expect(onClose).toHaveBeenCalledWith(false);
    });
  });

  describe('goBack', () => {
    it('is called when the sheet dismisses', () => {
      const goBack = jest.fn();
      render(<BottomSheet goBack={goBack} />);

      dismissSheet();

      expect(goBack).toHaveBeenCalledTimes(1);
    });

    it('is not called twice on duplicate dismiss events', () => {
      const goBack = jest.fn();
      render(<BottomSheet goBack={goBack} />);

      dismissSheet();
      dismissSheet();

      expect(goBack).toHaveBeenCalledTimes(1);
    });

    it('is called again after the sheet is reopened and dismissed', () => {
      const goBack = jest.fn();
      render(<BottomSheet goBack={goBack} />);

      dismissSheet();
      presentSheet();
      dismissSheet();

      expect(goBack).toHaveBeenCalledTimes(2);
    });
  });

  describe('imperative ref', () => {
    describe('onOpenBottomSheet', () => {
      it('presents the sheet', () => {
        const ref = createRef<BottomSheetRef>();
        render(<BottomSheet ref={ref} />);

        act(() => {
          ref.current?.onOpenBottomSheet();
        });

        expect(mockPresent).toHaveBeenCalledTimes(1);
      });

      it('runs the callback after the sheet presents', () => {
        const ref = createRef<BottomSheetRef>();
        const callback = jest.fn();
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onOpenBottomSheet(callback);
        });

        presentSheet();

        expect(callback).toHaveBeenCalledTimes(1);
      });

      it('calls onOpen with true when a callback is pending', () => {
        const ref = createRef<BottomSheetRef>();
        const onOpen = jest.fn();
        render(<BottomSheet ref={ref} onOpen={onOpen} />);
        act(() => {
          ref.current?.onOpenBottomSheet(jest.fn());
        });

        presentSheet();

        expect(onOpen).toHaveBeenCalledWith(true);
      });

      it('drops the callback if presenting fails', async () => {
        const ref = createRef<BottomSheetRef>();
        const callback = jest.fn();
        mockPresent.mockRejectedValueOnce(new Error('present failed'));
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onOpenBottomSheet(callback);
        });
        await flushPromises();

        dismissSheet();

        expect(callback).not.toHaveBeenCalled();
      });
    });

    describe('onCloseBottomSheet', () => {
      it('dismisses the sheet', () => {
        const ref = createRef<BottomSheetRef>();
        render(<BottomSheet ref={ref} />);

        act(() => {
          ref.current?.onCloseBottomSheet();
        });

        expect(mockDismiss).toHaveBeenCalledTimes(1);
      });

      it('runs the callback after the sheet dismisses', () => {
        const ref = createRef<BottomSheetRef>();
        const callback = jest.fn();
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onCloseBottomSheet(callback);
        });

        dismissSheet();

        expect(callback).toHaveBeenCalledTimes(1);
      });

      it('runs the callback once on duplicate dismiss events', () => {
        const ref = createRef<BottomSheetRef>();
        const callback = jest.fn();
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onCloseBottomSheet(callback);
        });

        dismissSheet();
        dismissSheet();

        expect(callback).toHaveBeenCalledTimes(1);
      });

      it('calls onClose with true when a callback is pending', () => {
        const ref = createRef<BottomSheetRef>();
        const onClose = jest.fn();
        render(<BottomSheet ref={ref} onClose={onClose} />);
        act(() => {
          ref.current?.onCloseBottomSheet(jest.fn());
        });

        dismissSheet();

        expect(onClose).toHaveBeenCalledWith(true);
      });

      it('ignores duplicate close requests', () => {
        const ref = createRef<BottomSheetRef>();
        render(<BottomSheet ref={ref} />);

        act(() => {
          ref.current?.onCloseBottomSheet();
          ref.current?.onCloseBottomSheet();
        });

        expect(mockDismiss).toHaveBeenCalledTimes(1);
      });

      it('accepts a new close request after the sheet is reopened', () => {
        const ref = createRef<BottomSheetRef>();
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onCloseBottomSheet();
        });
        dismissSheet();
        presentSheet();

        act(() => {
          ref.current?.onCloseBottomSheet();
        });

        expect(mockDismiss).toHaveBeenCalledTimes(2);
      });

      it('accepts a new close request if dismissing fails', async () => {
        const ref = createRef<BottomSheetRef>();
        mockDismiss.mockRejectedValueOnce(new Error('dismiss failed'));
        render(<BottomSheet ref={ref} />);
        act(() => {
          ref.current?.onCloseBottomSheet();
        });
        await flushPromises();

        act(() => {
          ref.current?.onCloseBottomSheet();
        });

        expect(mockDismiss).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('when className is provided', () => {
    it('applies className to the sheet content', () => {
      const { getByTestId } = render(
        <BottomSheet testID="bottom-sheet" className="px-4" />,
      );

      expect(getByTestId('bottom-sheet')).toHaveStyle(tw`px-4`);
    });

    it('lets className win over deprecated twClassName on conflicts', () => {
      const { getByTestId } = render(
        <BottomSheet
          testID="bottom-sheet"
          twClassName="pt-8"
          className="pt-2"
        />,
      );

      expect(getByTestId('bottom-sheet')).toHaveStyle(tw`pt-2`);
    });

    it('still applies deprecated twClassName', () => {
      const { getByTestId } = render(
        <BottomSheet testID="bottom-sheet" twClassName="px-6" />,
      );

      expect(getByTestId('bottom-sheet')).toHaveStyle(tw`px-6`);
    });

    it('lets style win over className on conflicts', () => {
      const { getByTestId } = render(
        <BottomSheet
          testID="bottom-sheet"
          className="pt-2"
          style={{ paddingTop: 20 }}
        />,
      );

      expect(getByTestId('bottom-sheet')).toHaveStyle({ paddingTop: 20 });
    });
  });
});
