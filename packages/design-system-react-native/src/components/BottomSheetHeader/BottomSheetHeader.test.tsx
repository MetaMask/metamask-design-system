import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { render, fireEvent, renderHook } from '@testing-library/react-native';
import React from 'react';

import { BottomSheetHeader } from './BottomSheetHeader';

describe('BottomSheetHeader', () => {
  describe('rendering', () => {
    it('renders correctly with default props', () => {
      const { getByTestId } = render(
        <BottomSheetHeader testID="header">Header title</BottomSheetHeader>,
      );
      expect(getByTestId('header')).toBeOnTheScreen();
    });

    it('defaults title accessibilityRole to header via HeaderBase', () => {
      const { getByText } = render(
        <BottomSheetHeader>Header title</BottomSheetHeader>,
      );

      expect(getByText('Header title').props.accessibilityRole).toBe('header');
    });

    it('allows overriding title accessibilityRole via textProps', () => {
      const { getByText } = render(
        <BottomSheetHeader textProps={{ accessibilityRole: 'text' }}>
          Header title
        </BottomSheetHeader>,
      );

      expect(getByText('Header title').props.accessibilityRole).toBe('text');
    });
  });

  describe('testID', () => {
    it('applies testID to the root container via ViewProps', () => {
      const { getByTestId } = render(
        <BottomSheetHeader testID="my-header">Title</BottomSheetHeader>,
      );
      expect(getByTestId('my-header')).toBeOnTheScreen();
    });

    it('passes through accessibilityLabel via ViewProps', () => {
      const { getByLabelText } = render(
        <BottomSheetHeader accessibilityLabel="Sheet header">
          Title
        </BottomSheetHeader>,
      );
      expect(getByLabelText('Sheet header')).toBeOnTheScreen();
    });
  });

  describe('onBack', () => {
    it('renders back button when onBack is provided', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onBack={() => null}
          backButtonProps={{ testID: 'back-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('back-button')).toBeOnTheScreen();
    });

    it('applies default accessibility label to the back button', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onBack={() => null}
          backButtonProps={{ testID: 'back-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('back-button').props.accessibilityLabel).toBe('Back');
    });

    it('allows overriding back button accessibility label via backButtonProps', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onBack={() => null}
          backButtonProps={{
            testID: 'back-button',
            accessibilityLabel: 'Go back',
          }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('back-button').props.accessibilityLabel).toBe(
        'Go back',
      );
    });

    it('calls onBack when back button is pressed', () => {
      const onBack = jest.fn();
      const { getByTestId } = render(
        <BottomSheetHeader
          onBack={onBack}
          backButtonProps={{ testID: 'back-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );

      fireEvent.press(getByTestId('back-button'));
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('does not render back button when onBack is not provided', () => {
      const { queryByTestId } = render(
        <BottomSheetHeader backButtonProps={{ testID: 'back-button' }}>
          Header title
        </BottomSheetHeader>,
      );
      expect(queryByTestId('back-button')).toBeNull();
    });
  });

  describe('onClose', () => {
    it('renders close button when onClose is provided', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onClose={() => null}
          closeButtonProps={{ testID: 'close-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('close-button')).toBeOnTheScreen();
    });

    it('applies default accessibility label to the close button', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onClose={() => null}
          closeButtonProps={{ testID: 'close-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('close-button').props.accessibilityLabel).toBe(
        'Close',
      );
    });

    it('allows overriding close button accessibility label via closeButtonProps', () => {
      const { getByTestId } = render(
        <BottomSheetHeader
          onClose={() => null}
          closeButtonProps={{
            testID: 'close-button',
            accessibilityLabel: 'Close modal',
          }}
        >
          Header title
        </BottomSheetHeader>,
      );
      expect(getByTestId('close-button').props.accessibilityLabel).toBe(
        'Close modal',
      );
    });

    it('calls onClose when close button is pressed', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(
        <BottomSheetHeader
          onClose={onClose}
          closeButtonProps={{ testID: 'close-button' }}
        >
          Header title
        </BottomSheetHeader>,
      );

      fireEvent.press(getByTestId('close-button'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not render close button when onClose is not provided', () => {
      const { queryByTestId } = render(
        <BottomSheetHeader closeButtonProps={{ testID: 'close-button' }}>
          Header title
        </BottomSheetHeader>,
      );
      expect(queryByTestId('close-button')).toBeNull();
    });
  });

  describe('backButtonProps and closeButtonProps', () => {
    it('renders both buttons with configurable testIDs and accessibility labels', () => {
      const onBack = jest.fn();
      const onClose = jest.fn();
      const { getByTestId } = render(
        <BottomSheetHeader
          testID="header"
          onBack={onBack}
          backButtonProps={{
            testID: 'custom-back',
            accessibilityLabel: 'Go back',
          }}
          onClose={onClose}
          closeButtonProps={{
            testID: 'custom-close',
            accessibilityLabel: 'Close modal',
          }}
        >
          Header title
        </BottomSheetHeader>,
      );

      // Root element testID from ViewProps
      expect(getByTestId('header')).toBeOnTheScreen();

      // Interactive element testIDs from button props
      const backButton = getByTestId('custom-back');
      const closeButton = getByTestId('custom-close');
      expect(backButton).toBeOnTheScreen();
      expect(closeButton).toBeOnTheScreen();
      expect(backButton.props.accessibilityLabel).toBe('Go back');
      expect(closeButton.props.accessibilityLabel).toBe('Close modal');
    });
  });

  describe('className', () => {
    it('accepts className for custom styling', () => {
      const { getByTestId } = render(
        <BottomSheetHeader testID="header" className="pb-2">
          Title
        </BottomSheetHeader>,
      );
      expect(getByTestId('header')).toBeOnTheScreen();
    });
  });

  describe('style', () => {
    it('accepts custom style prop', () => {
      const { getByTestId } = render(
        <BottomSheetHeader testID="header" style={{ marginBottom: 8 }}>
          Title
        </BottomSheetHeader>,
      );
      expect(getByTestId('header')).toBeOnTheScreen();
    });
  });

  describe('when className is provided', () => {
    let tw: ReturnType<typeof useTailwind>;

    beforeAll(() => {
      tw = renderHook(() => useTailwind()).result.current;
    });

    it('applies className over component defaults', () => {
      const { getByTestId } = render(
        <BottomSheetHeader testID="header" className="px-4">
          Title
        </BottomSheetHeader>,
      );

      expect(getByTestId('header')).toHaveStyle(tw`px-4`);
    });
  });
});
