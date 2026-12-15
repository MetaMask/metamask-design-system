import { SensitiveTextLength } from '@metamask/design-system-shared';
import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { render, renderHook } from '@testing-library/react-native';
import React from 'react';

import { Text } from '../../Text';

import { TextOrChildren } from './TextOrChildren';

describe('TextOrChildren', () => {
  it('renders Text component when children is a string', () => {
    const { getByText } = render(<TextOrChildren>Sample Text</TextOrChildren>);
    expect(getByText('Sample Text')).toBeDefined();
  });

  it('renders Text component when children is a number', () => {
    const { getByText } = render(<TextOrChildren>{1234}</TextOrChildren>);
    expect(getByText('1234')).toBeDefined();
  });

  it('renders Text component when children is zero', () => {
    const { getByText } = render(<TextOrChildren>{0}</TextOrChildren>);
    expect(getByText('0')).toBeDefined();
  });

  it('hides string children when textProps.isHidden is true', () => {
    const { getByText, queryByText } = render(
      <TextOrChildren textProps={{ isHidden: true }}>
        Sensitive information
      </TextOrChildren>,
    );

    expect(queryByText('Sensitive information')).toBeNull();
    expect(getByText('••••••')).toBeDefined();
  });

  it('renders custom bullet length when textProps.length is set with isHidden', () => {
    const { getByText } = render(
      <TextOrChildren
        textProps={{ isHidden: true, length: SensitiveTextLength.Medium }}
      >
        Sensitive information
      </TextOrChildren>,
    );

    expect(
      getByText('•'.repeat(Number(SensitiveTextLength.Medium))),
    ).toBeDefined();
  });

  it('renders child components when children is not a string', () => {
    const { getByText } = render(
      <TextOrChildren>
        <Text>Nested Text</Text>
      </TextOrChildren>,
    );

    expect(getByText('Nested Text')).toBeDefined();
  });

  it('does not hide ReactNode children when textProps.isHidden is true', () => {
    const { getByText, queryByText } = render(
      <TextOrChildren textProps={{ isHidden: true }}>
        <Text>Nested Text</Text>
      </TextOrChildren>,
    );

    expect(getByText('Nested Text')).toBeDefined();
    expect(queryByText('••••••')).toBeNull();
  });

  it('renders nothing when children is null', () => {
    const { toJSON } = render(<TextOrChildren>{null}</TextOrChildren>);
    expect(toJSON()).toBeNull();
  });

  it('applies className to the rendered Text when children is a string', () => {
    const tw = renderHook(() => useTailwind()).result.current;
    const { getByText } = render(
      <TextOrChildren className="ml-2">Styled Text</TextOrChildren>,
    );

    expect(getByText('Styled Text')).toHaveStyle(tw`ml-2`);
  });
});
