import type {Meta, StoryObj} from '@storybook/nextjs-vite';
import {HomeContent} from './home-content';

const meta = {
  title: 'Components/HomeContent',
  component: HomeContent
} satisfies Meta<typeof HomeContent>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
