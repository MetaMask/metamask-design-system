import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { fireEvent, render, renderHook } from '@testing-library/react-native';
import React from 'react';
import { useSharedValue } from 'react-native-reanimated';

import { BottomSheetOverlay } from './BottomSheetOverlay';

describe('BottomSheetOverlay', () => {
  describe('when the open progress is wired', () => {
    // The opacity derives from the open progress; on device the progress runs
    // through Easing.out(Easing.cubic), which the Reanimated Jest mock
    // replaces with the identity function, so the tests below assert the
    // wiring (progress × fade) rather than the curve itself.
    it.each([
      [0, 0],
      [0.5, 0.5],
      [1, 1],
    ])(
      'derives the backdrop opacity from the open progress (%s)',
      (progress, expectedOpacity) => {
        const { result } = renderHook(() => useSharedValue(progress));

        const { getByTestId } = render(
          <BottomSheetOverlay
            testID="overlay"
            animatedOpenProgress={result.current}
          />,
        );

        expect(getByTestId('overlay')).toHaveStyle({
          opacity: expectedOpacity,
        });
      },
    );

    it.each([
      { openProgress: 0.5, backdropFade: 0.5, opacity: 0.25 },
      { openProgress: 1, backdropFade: 0, opacity: 0 },
    ])(
      'multiplies the open progress by the backdrop fade ($openProgress × $backdropFade)',
      ({ openProgress, backdropFade, opacity }) => {
        const progressValue = renderHook(() => useSharedValue(openProgress))
          .result.current;
        const fadeValue = renderHook(() => useSharedValue(backdropFade)).result
          .current;

        const { getByTestId } = render(
          <BottomSheetOverlay
            testID="overlay"
            animatedOpenProgress={progressValue}
            animatedBackdropFade={fadeValue}
          />,
        );

        expect(getByTestId('overlay')).toHaveStyle({ opacity });
      },
    );
  });

  it('renders correctly', () => {
    const { getByTestId } = render(<BottomSheetOverlay testID="overlay" />);
    expect(getByTestId('overlay')).toBeDefined();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const testID = 'overlay-touchable';
    const { getByTestId } = render(
      <BottomSheetOverlay
        onPress={onPress}
        touchableOpacityProps={{ testID }}
      />,
    );

    fireEvent.press(getByTestId(testID));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  describe('when className is provided', () => {
    let twClassNames: ReturnType<typeof useTailwind>;

    beforeAll(() => {
      twClassNames = renderHook(() => useTailwind()).result.current;
    });

    it('applies className after component classes', () => {
      const { getByTestId } = render(
        <BottomSheetOverlay testID="overlay" className="mt-2" />,
      );

      expect(getByTestId('overlay')).toHaveStyle(twClassNames`mt-2`);
    });
  });
});
