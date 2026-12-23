import { IconName } from '@metamask/design-system-shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { createRef } from 'react';

import { MainActionButton } from './MainActionButton';

describe('MainActionButton', () => {
  describe('when rendering', () => {
    it('renders the label inside the button', () => {
      render(<MainActionButton iconName={IconName.Add} label="Add" />);

      expect(screen.getByRole('button')).toHaveTextContent('Add');
    });

    it('renders the icon above the optional children and the label', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          iconProps={{ 'data-testid': 'icon' }}
          labelProps={{ 'data-testid': 'label' }}
        >
          <span data-testid="children-content">1.5 ETH</span>
        </MainActionButton>,
      );

      const descendants = Array.from(
        screen.getByRole('button').querySelectorAll('*'),
      );
      const positionOf = (element: Element) => descendants.indexOf(element);
      const icon = screen.getByTestId('icon');
      const childrenContent = screen.getByTestId('children-content');
      const label = screen.getByTestId('label');

      expect(positionOf(icon)).toBeLessThan(positionOf(childrenContent));
      expect(positionOf(childrenContent)).toBeLessThan(positionOf(label));
    });

    it('forwards a ref to the button element', () => {
      const ref = createRef<HTMLButtonElement>();

      render(
        <MainActionButton ref={ref} iconName={IconName.Add} label="Add" />,
      );

      expect(ref.current).toBeInstanceOf(HTMLButtonElement);
      expect(ref.current).toHaveTextContent('Add');
    });

    it('forwards additional props to the button element', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          data-testid="main-action-button"
        />,
      );

      expect(screen.getByTestId('main-action-button')).toBeInTheDocument();
    });

    it('applies the style prop to the button element', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          style={{ marginTop: '8px' }}
        />,
      );

      expect(screen.getByRole('button')).toHaveStyle({ marginTop: '8px' });
    });
  });

  describe('when children is provided', () => {
    it('renders the children content', () => {
      render(
        <MainActionButton iconName={IconName.Add} label="Add">
          <span data-testid="children-content">1.5 ETH</span>
        </MainActionButton>,
      );

      expect(screen.getByTestId('children-content')).toBeInTheDocument();
    });
  });

  describe('when children is omitted', () => {
    it('renders no children content', () => {
      render(<MainActionButton iconName={IconName.Add} label="Add" />);

      expect(screen.queryByTestId('children-content')).not.toBeInTheDocument();
    });
  });

  describe('when children is false', () => {
    it('renders no children content', () => {
      render(
        <MainActionButton iconName={IconName.Add} label="Add">
          {false}
        </MainActionButton>,
      );

      expect(screen.queryByTestId('children-content')).not.toBeInTheDocument();
    });
  });

  describe('when enabled', () => {
    it('applies interactive styling', () => {
      render(<MainActionButton iconName={IconName.Add} label="Add" />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass(
        'bg-muted',
        'hover:bg-muted-hover',
        'active:bg-muted-pressed',
      );
      expect(button).not.toHaveClass('opacity-50');
    });

    it('calls onClick when clicked', async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();

      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          onClick={onClick}
        />,
      );

      await user.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('when isDisabled is true', () => {
    it('disables the button', () => {
      render(
        <MainActionButton iconName={IconName.Add} label="Add" isDisabled />,
      );

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('applies disabled styling without interactive styling', () => {
      render(
        <MainActionButton iconName={IconName.Add} label="Add" isDisabled />,
      );

      const button = screen.getByRole('button');
      expect(button).toHaveClass('cursor-not-allowed', 'opacity-50');
      expect(button).not.toHaveClass('hover:bg-muted-hover');
    });

    it('does not call onClick', async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();

      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          isDisabled
          onClick={onClick}
        />,
      );

      await user.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('when iconProps is provided', () => {
    it('forwards props to the icon while keeping the controlled name and color', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          iconProps={{ 'data-testid': 'icon', className: 'size-6' }}
        />,
      );

      const icon = screen.getByTestId('icon');
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveClass('size-6');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('when labelProps is provided', () => {
    it('forwards props to the label and merges classes after the component classes', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          labelProps={{ 'data-testid': 'label', className: 'mt-4' }}
        />,
      );

      const label = screen.getByTestId('label');
      expect(label).toHaveClass('mt-4', 'w-full', 'text-center', 'truncate');
    });
  });

  describe('when className is provided', () => {
    it('merges className after the component classes so overrides win', () => {
      render(
        <MainActionButton
          iconName={IconName.Add}
          label="Add"
          className="rounded-full"
        />,
      );

      const button = screen.getByRole('button');
      expect(button).toHaveClass('rounded-full');
      expect(button).not.toHaveClass('rounded-2xl');
    });
  });
});
