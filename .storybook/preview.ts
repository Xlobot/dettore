// .storybook/preview.ts
import type { Preview } from '@storybook/react';
import '../src/app/globals.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: 'cloudfo-dark',
      values: [
        { name: 'cloudfo-dark', value: '#0a0f1e' },
        { name: 'cloudfo-card', value: '#0d1526' },
        { name: 'white', value: '#ffffff' },
      ],
    },
  },
};

export default preview;
