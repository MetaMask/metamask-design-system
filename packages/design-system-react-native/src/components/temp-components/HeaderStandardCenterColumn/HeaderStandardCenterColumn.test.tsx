import { useTailwind } from '@metamask/design-system-twrnc-preset';
import { render, renderHook } from '@testing-library/react-native';
import React from 'react';

import { Text, TextVariant } from '../../Text';

import { HeaderStandardCenterColumn } from './HeaderStandardCenterColumn';

describe('HeaderStandardCenterColumn', () => {
  it('renders title', () => {
    const { getByText } = render(<HeaderStandardCenterColumn title="Main" />);

    expect(getByText('Main')).toBeDefined();
  });

  it('renders title and string subtitle', () => {
    const { getByText } = render(
      <HeaderStandardCenterColumn title="Main" subtitle="Sub" />,
    );

    expect(getByText('Main')).toBeDefined();
    expect(getByText('Sub')).toBeDefined();
  });

  it('renders subtitle as a React node', () => {
    const { getByText } = render(
      <HeaderStandardCenterColumn
        title="Main"
        subtitle={<Text variant={TextVariant.BodySm}>Node</Text>}
      />,
    );

    expect(getByText('Node')).toBeDefined();
  });

  describe('when subtitle className is provided', () => {
    let tw: ReturnType<typeof useTailwind>;

    beforeAll(() => {
      tw = renderHook(() => useTailwind()).result.current;
    });

    it('applies className over component defaults on the subtitle text', () => {
      const { getByTestId } = render(
        <HeaderStandardCenterColumn
          title="Main"
          subtitle="Sub"
          subtitleProps={{
            testID: 'subtitle-text',
            className: '-mt-2',
          }}
        />,
      );

      expect(getByTestId('subtitle-text')).toHaveStyle(tw`-mt-2`);
    });

    it('keeps -mt-0.5 on the subtitle when subtitleProps has className', () => {
      const { getByTestId } = render(
        <HeaderStandardCenterColumn
          title="Main"
          subtitle="Sub"
          subtitleProps={{ testID: 'subtitle-text-merge', className: 'px-1' }}
        />,
      );

      expect(getByTestId('subtitle-text-merge')).toHaveStyle(tw`-mt-0.5 px-1`);
    });
  });

  it('applies className to the root Box', () => {
    const tw = renderHook(() => useTailwind()).result.current;
    const { root } = render(
      <HeaderStandardCenterColumn title="Main" className="px-4" />,
    );

    expect(root).toHaveStyle(tw`px-4`);
  });
});
