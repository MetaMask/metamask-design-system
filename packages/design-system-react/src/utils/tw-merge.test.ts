/* eslint-disable tailwindcss/no-contradicting-classname */
import { twMerge } from './tw-merge';

describe('twMerge utility', () => {
  describe('text color conflicts', () => {
    it('should override default text color with alternative', () => {
      const result = twMerge('text-alternative text-default');
      expect(result).toBe('text-default');
    });

    it('should override alternative text color with muted', () => {
      const result = twMerge('text-alternative text-muted');
      expect(result).toBe('text-muted');
    });

    it('should maintain the last text color in a sequence', () => {
      const result = twMerge('text-alternative text-default text-muted');
      expect(result).toBe('text-muted');
    });
  });

  describe('typography variant conflicts', () => {
    it('should handle small variant overrides', () => {
      const result = twMerge('text-s-body-md text-s-heading-lg');
      expect(result).toBe('text-s-heading-lg');
    });

    it('should handle large variant overrides', () => {
      const result = twMerge('text-l-body-md text-l-heading-lg');
      expect(result).toBe('text-l-heading-lg');
    });

    it('should handle mixed size variant overrides', () => {
      const result = twMerge('text-l-heading-lg text-s-body-md');
      expect(result).toBe('text-s-body-md');
    });
  });

  describe('typography variant line height conflicts', () => {
    it('keeps the last variant line height', () => {
      const result = twMerge('leading-s-body-md', 'leading-l-heading-lg');
      expect(result).toBe('leading-l-heading-lg');
    });

    it('lets an arbitrary line height override a variant line height', () => {
      const result = twMerge(
        'leading-s-display-lg md:leading-l-display-lg',
        'leading-[0.8] md:leading-[0.8]',
      );
      expect(result).toBe('leading-[0.8] md:leading-[0.8]');
    });

    it('lets a standard line height override a variant line height', () => {
      const result = twMerge('leading-s-body-md', 'leading-tight');
      expect(result).toBe('leading-tight');
    });
  });

  describe('typography variant letter spacing conflicts', () => {
    it('keeps the last variant letter spacing', () => {
      const result = twMerge('tracking-s-body-md', 'tracking-l-heading-lg');
      expect(result).toBe('tracking-l-heading-lg');
    });

    it('lets an arbitrary letter spacing override a variant letter spacing', () => {
      const result = twMerge(
        'tracking-s-display-lg md:tracking-l-display-lg',
        'tracking-[-0.02em] md:tracking-[-0.02em]',
      );
      expect(result).toBe('tracking-[-0.02em] md:tracking-[-0.02em]');
    });

    it('lets a standard letter spacing override a variant letter spacing', () => {
      const result = twMerge('tracking-s-body-md', 'tracking-wide');
      expect(result).toBe('tracking-wide');
    });
  });

  describe('full typography variant overrides', () => {
    it('replaces only the overridden properties of a Text variant', () => {
      const result = twMerge(
        'text-s-display-lg leading-s-display-lg tracking-s-display-lg md:text-l-display-lg md:leading-l-display-lg md:tracking-l-display-lg',
        'leading-[0.8] tracking-[-0.02em] md:leading-[0.8] md:tracking-[-0.02em]',
      );
      expect(result).toBe(
        'text-s-display-lg md:text-l-display-lg leading-[0.8] tracking-[-0.02em] md:leading-[0.8] md:tracking-[-0.02em]',
      );
    });
  });

  describe('font weight conflicts', () => {
    it('should handle standard Tailwind font weight overrides', () => {
      const result = twMerge('font-bold font-medium');
      expect(result).toBe('font-medium');
    });

    it('should handle mixed standard and custom font weight overrides', () => {
      const result = twMerge('font-bold font-regular');
      expect(result).toBe('font-regular');
    });
  });

  describe('font family conflicts', () => {
    it('keeps the last design system font family', () => {
      const result = twMerge('font-default font-hero');
      expect(result).toBe('font-hero');
    });
  });

  describe('complex class combinations', () => {
    it('should handle multiple property conflicts simultaneously', () => {
      const result = twMerge('text-l-heading-lg font-bold text-alternative');
      expect(result).toBe('text-l-heading-lg font-bold text-alternative');
    });

    it('should preserve non-conflicting classes', () => {
      const result = twMerge('px-4 py-2 font-bold text-alternative');
      expect(result).toBe('px-4 py-2 font-bold text-alternative');
    });
  });

  describe('variant class validation', () => {
    it('should handle all small variant classes', () => {
      const smallVariants = [
        'text-s-display-xl',
        'text-s-display-md',
        'text-s-heading-lg',
        'text-s-heading-md',
        'text-s-heading-sm',
        'text-s-body-lg',
        'text-s-body-md',
        'text-s-body-sm',
        'text-s-body-xs',
        'text-s-page-heading',
        'text-s-section-heading',
        'text-s-button-label-md',
        'text-s-button-label-lg',
        'text-s-amount-display-lg',
      ];

      const result = twMerge(smallVariants.join(' '));
      expect(result).toBe('text-s-amount-display-lg'); // Should keep last one
    });

    it('should handle all large variant classes', () => {
      const largeVariants = [
        'text-l-display-xl',
        'text-l-display-md',
        'text-l-heading-lg',
        'text-l-heading-md',
        'text-l-heading-sm',
        'text-l-body-lg',
        'text-l-body-md',
        'text-l-body-sm',
        'text-l-body-xs',
        'text-l-page-heading',
        'text-l-section-heading',
        'text-l-button-label-md',
        'text-l-button-label-lg',
        'text-l-amount-display-lg',
      ];

      const result = twMerge(largeVariants.join(' '));
      expect(result).toBe('text-l-amount-display-lg'); // Should keep last one
    });
  });
});
