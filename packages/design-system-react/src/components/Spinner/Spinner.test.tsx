import {
  IconColor,
  IconSize,
  TextColor,
  TextVariant,
} from '@metamask/design-system-shared';
import { render } from '@testing-library/react';
import React, { createRef } from 'react';

import { Spinner } from './Spinner';

const ROOT_TEST_ID = 'spinner-root';
const ICON_TEST_ID = 'spinner-icon';
const TEXT_TEST_ID = 'spinner-text';

describe('Spinner', () => {
  describe('rendering', () => {
    it('renders the spinner icon without loading text by default', () => {
      const { getByTestId, queryByTestId } = render(
        <Spinner
          data-testid={ROOT_TEST_ID}
          spinnerIconProps={{ 'data-testid': ICON_TEST_ID }}
        />,
      );

      expect(getByTestId(ICON_TEST_ID)).toBeInTheDocument();
      expect(queryByTestId(TEXT_TEST_ID)).toBeNull();
    });

    it('renders the loading text when provided', () => {
      const { getByTestId, getByText } = render(
        <Spinner
          loadingText="Loading"
          loadingTextProps={{ 'data-testid': TEXT_TEST_ID }}
          spinnerIconProps={{ 'data-testid': ICON_TEST_ID }}
        />,
      );

      expect(getByText('Loading')).toBeInTheDocument();
      expect(getByTestId(TEXT_TEST_ID)).toBeInTheDocument();
    });
  });

  describe('color', () => {
    it('defaults the icon to the default icon color', () => {
      const { getByTestId } = render(
        <Spinner spinnerIconProps={{ 'data-testid': ICON_TEST_ID }} />,
      );

      expect(getByTestId(ICON_TEST_ID)).toHaveClass('text-icon-default');
    });

    it('applies the given color to the icon', () => {
      const { getByTestId } = render(
        <Spinner
          color={IconColor.PrimaryDefault}
          spinnerIconProps={{ 'data-testid': ICON_TEST_ID }}
        />,
      );

      expect(getByTestId(ICON_TEST_ID)).toHaveClass('text-primary-default');
    });
  });

  describe('spinnerIconProps', () => {
    it('forwards passthrough props to the icon', () => {
      const { getByTestId } = render(
        <Spinner
          spinnerIconProps={{ 'data-testid': ICON_TEST_ID, size: IconSize.Lg }}
        />,
      );

      expect(getByTestId(ICON_TEST_ID)).toHaveClass('w-6 h-6');
    });

    it('keeps the rotation animation when spinnerIconProps className is set', () => {
      const { getByTestId } = render(
        <Spinner
          spinnerIconProps={{
            'data-testid': ICON_TEST_ID,
            className: 'opacity-50',
          }}
        />,
      );

      expect(getByTestId(ICON_TEST_ID)).toHaveClass('motion-safe:animate-spin');
      expect(getByTestId(ICON_TEST_ID)).toHaveClass('opacity-50');
    });
  });

  describe('loadingTextProps', () => {
    it('applies loading text variant and color overrides', () => {
      const { getByTestId } = render(
        <Spinner
          loadingText="Loading"
          loadingTextProps={{
            'data-testid': TEXT_TEST_ID,
            variant: TextVariant.BodySm,
            color: TextColor.TextAlternative,
          }}
        />,
      );

      expect(getByTestId(TEXT_TEST_ID)).toHaveClass('text-alternative');
    });
  });

  describe('root layout', () => {
    it('lays out the icon and text in a centered row', () => {
      const { getByTestId } = render(
        <Spinner data-testid={ROOT_TEST_ID} loadingText="Loading" />,
      );

      expect(getByTestId(ROOT_TEST_ID)).toHaveClass('flex-row');
      expect(getByTestId(ROOT_TEST_ID)).toHaveClass('items-center');
      expect(getByTestId(ROOT_TEST_ID)).toHaveClass('gap-2');
    });

    it('merges className into the root classes', () => {
      const { getByTestId } = render(
        <Spinner data-testid={ROOT_TEST_ID} className="mt-4" />,
      );

      expect(getByTestId(ROOT_TEST_ID)).toHaveClass('flex-row');
      expect(getByTestId(ROOT_TEST_ID)).toHaveClass('mt-4');
    });

    it('applies the style prop to the root', () => {
      const { getByTestId } = render(
        <Spinner data-testid={ROOT_TEST_ID} style={{ marginTop: 8 }} />,
      );

      expect(getByTestId(ROOT_TEST_ID)).toHaveStyle({ marginTop: '8px' });
    });

    it('forwards DOM props to the root', () => {
      const { getByTestId } = render(
        <Spinner data-testid={ROOT_TEST_ID} aria-busy="true" />,
      );

      expect(getByTestId(ROOT_TEST_ID)).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('ref', () => {
    it('forwards the ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      render(<Spinner ref={ref} data-testid={ROOT_TEST_ID} />);

      expect(ref.current).not.toBeNull();
      expect(ref.current?.tagName).toBe('DIV');
    });
  });
});
