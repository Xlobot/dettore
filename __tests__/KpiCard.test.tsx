// __tests__/KpiCard.test.tsx — Unit tests for KpiCard component
import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/jest-globals';
import KpiCard from '../src/components/KpiCard';
import type { KPI } from '../src/lib/mockData';

// Type global `jest` without shadowing it so SWC/Jest hoists `jest.mock` above imports
declare const jest: typeof import('@jest/globals').jest;

// Mock Recharts to avoid SVG rendering issues in jsdom while keeping SVG children valid
jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-responsive-container">{children}</div>
  ),
  AreaChart: ({ children }: { children: React.ReactNode }) => (
    <svg data-testid="recharts-area-chart">{children}</svg>
  ),
  Area: () => <g data-testid="recharts-area" />,
  Tooltip: () => <g data-testid="recharts-tooltip" />,
}));

const mockKpi: KPI = {
  label: 'Monthly Revenue',
  value: '$234,000',
  delta: 11.4,
  trend: [98000, 112000, 105000, 128000, 143000, 158000, 147000, 162000, 175000, 188000, 210000, 234000],
  unit: '$',
  color: '#22d3ee',
};

const mockKpiNegative: KPI = {
  label: 'Monthly Expenses',
  value: '$98,000',
  delta: -4.3,
  trend: [62000, 67000, 70000, 73000, 78000, 81000, 83000, 85000, 88000, 90000, 94000, 98000],
  unit: '$',
  color: '#f43f5e',
};

const mockKpiNeutral: KPI = {
  label: 'Churn Rate',
  value: '2.3%',
  delta: 0,
  trend: [2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3],
  unit: '%',
  color: '#fb923c',
};

describe('KpiCard', () => {
  it('renders the KPI label correctly', () => {
    render(<KpiCard kpi={mockKpi} />);
    expect(screen.getByText('Monthly Revenue')).toBeInTheDocument();
  });

  it('renders the KPI value correctly', () => {
    render(<KpiCard kpi={mockKpi} />);
    expect(screen.getByTestId('kpi-value')).toHaveTextContent('$234,000');
  });

  it('renders positive delta with a "+" prefix', () => {
    render(<KpiCard kpi={mockKpi} />);
    const delta = screen.getByTestId('kpi-delta');
    expect(delta).toHaveTextContent('+11.4%');
  });

  it('renders negative delta without a "+" prefix', () => {
    render(<KpiCard kpi={mockKpiNegative} />);
    const delta = screen.getByTestId('kpi-delta');
    expect(delta).toHaveTextContent('-4.3%');
    expect(delta).not.toHaveTextContent('+-4.3%');
  });

  it('applies "up" class for positive delta', () => {
    render(<KpiCard kpi={mockKpi} />);
    const delta = screen.getByTestId('kpi-delta');
    expect(delta.className).toContain('up');
  });

  it('applies "down" class for negative delta', () => {
    render(<KpiCard kpi={mockKpiNegative} />);
    const delta = screen.getByTestId('kpi-delta');
    expect(delta.className).toContain('down');
  });

  it('shows "Up vs last month" for positive delta', () => {
    render(<KpiCard kpi={mockKpi} />);
    expect(screen.getByText(/Up vs last month/i)).toBeInTheDocument();
  });

  it('shows "Down vs last month" for negative delta', () => {
    render(<KpiCard kpi={mockKpiNegative} />);
    expect(screen.getByText(/Down vs last month/i)).toBeInTheDocument();
  });

  it('shows "Flat vs last month" for zero delta', () => {
    render(<KpiCard kpi={mockKpiNeutral} />);
    expect(screen.getByText(/Flat vs last month/i)).toBeInTheDocument();
  });

  it('renders the sparkline chart container', () => {
    render(<KpiCard kpi={mockKpi} />);
    expect(screen.getByTestId('recharts-responsive-container')).toBeInTheDocument();
  });

  it('renders the kpi-card test id', () => {
    render(<KpiCard kpi={mockKpi} />);
    expect(screen.getByTestId('kpi-card')).toBeInTheDocument();
  });

  it('renders a custom className when provided', () => {
    render(<KpiCard kpi={mockKpi} className="custom-test-class" />);
    const card = screen.getByTestId('kpi-card');
    expect(card.className).toContain('custom-test-class');
  });
});
