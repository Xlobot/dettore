// src/components/KpiCard.stories.tsx — Storybook stories for KpiCard
import type { Meta, StoryObj } from '@storybook/react';
import KpiCard from './KpiCard';
import type { KPI } from '@/lib/mockData';

const meta: Meta<typeof KpiCard> = {
  title: 'Components/KpiCard',
  component: KpiCard,
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'dark',
      values: [{ name: 'dark', value: '#0a0f1e' }],
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-72 p-4" style={{ background: '#0a0f1e', minHeight: '200px' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof KpiCard>;

const baseKpi: KPI = {
  label: 'Monthly Revenue',
  value: '$234,000',
  delta: 11.4,
  trend: [98000, 112000, 105000, 128000, 143000, 158000, 147000, 162000, 175000, 188000, 210000, 234000],
  unit: '$',
  color: '#22d3ee',
};

export const RevenueUp: Story = {
  args: {
    kpi: baseKpi,
  },
};

export const ProfitUp: Story = {
  args: {
    kpi: {
      label: 'Net Profit',
      value: '$136,000',
      delta: 17.2,
      trend: [36000, 45000, 35000, 55000, 65000, 77000, 64000, 77000, 87000, 98000, 116000, 136000],
      unit: '$',
      color: '#10b981',
    },
  },
};

export const ExpensesDown: Story = {
  args: {
    kpi: {
      label: 'Monthly Expenses',
      value: '$98,000',
      delta: -4.3,
      trend: [62000, 67000, 70000, 73000, 78000, 81000, 83000, 85000, 88000, 90000, 94000, 98000],
      unit: '$',
      color: '#f43f5e',
    },
  },
};

export const CashFlowUp: Story = {
  args: {
    kpi: {
      label: 'Cash Flow',
      value: '$121,000',
      delta: 15.2,
      trend: [31000, 38000, 29000, 48000, 57000, 68000, 55000, 69000, 79000, 88000, 105000, 121000],
      unit: '$',
      color: '#a78bfa',
    },
  },
};

export const ProfitMargin: Story = {
  args: {
    kpi: {
      label: 'Profit Margin',
      value: '58.1%',
      delta: 3.1,
      trend: [36.7, 40.2, 33.3, 43.0, 45.5, 48.7, 43.5, 47.5, 49.7, 52.1, 55.2, 58.1],
      unit: '%',
      color: '#fb923c',
    },
  },
};

export const NeutralDelta: Story = {
  args: {
    kpi: {
      label: 'Churn Rate',
      value: '2.3%',
      delta: 0,
      trend: [2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3],
      unit: '%',
      color: '#38bdf8',
    },
  },
};
