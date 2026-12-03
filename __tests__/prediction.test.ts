// __tests__/prediction.test.ts — Unit and regression tests for P&L prediction helpers
import { describe, it, expect } from '@jest/globals';
import {
  linearRegression,
  generateForecast,
  combineHistoricalAndForecast,
  calculateForecastSummary,
} from '../src/lib/prediction';
import { monthlyData } from '../src/lib/mockData';

describe('prediction', () => {
  it('handles empty array in linearRegression without NaN', () => {
    expect(linearRegression([])).toEqual({ slope: 0, intercept: 0 });
  });

  it('starts forecast from the month after startMonthIndex', () => {
    const forecast = generateForecast([], [], {
      growthRate: 0.1,
      expenseGrowthRate: 0.05,
      seasonalFactor: 1,
      months: 3,
      baseRevenue: 100000,
      baseExpenses: 50000,
      startMonthIndex: 11, // Dec -> Jan, Feb, Mar
    });

    expect(forecast.map((p) => p.month)).toEqual(['Jan', 'Feb', 'Mar']);
    expect(forecast.every((p) => p.isProjected)).toBe(true);
  });

  it('returns empty forecast when months <= 0', () => {
    expect(
      generateForecast([], [], {
        growthRate: 0.1,
        expenseGrowthRate: 0.05,
        seasonalFactor: 1,
        months: 0,
        baseRevenue: 100000,
        baseExpenses: 50000,
      })
    ).toEqual([]);
  });

  it('disambiguates duplicate month labels across historical and 24-month forecast', () => {
    const forecast = generateForecast([], [], {
      growthRate: 0.1,
      expenseGrowthRate: 0.05,
      seasonalFactor: 1,
      months: 24,
      baseRevenue: 234000,
      baseExpenses: 98000,
      startMonthIndex: 11,
    });

    const combined = combineHistoricalAndForecast(monthlyData, forecast);
    const labels = combined.map((d) => d.month);

    expect(combined).toHaveLength(36);
    expect(new Set(labels).size).toBe(36);
    expect(combined[12].month).toBe('Jan +1y');
    expect(combined[24].month).toBe('Jan +2y');
  });

  it('handles empty and zero-revenue forecasts safely in calculateForecastSummary', () => {
    expect(calculateForecastSummary([])).toEqual({
      totalRevenue: 0,
      totalExpenses: 0,
      totalProfit: 0,
      avgMargin: '0.0',
      peakMonth: 'N/A',
      peakProfit: 0,
    });

    expect(
      calculateForecastSummary([
        {
          month: 'Jan',
          revenue: 0,
          expenses: 1000,
          profit: -1000,
          cashFlow: -880,
          isProjected: true,
        },
      ])
    ).toEqual({
      totalRevenue: 0,
      totalExpenses: 1000,
      totalProfit: -1000,
      avgMargin: '0.0',
      peakMonth: 'Jan',
      peakProfit: -1000,
    });
  });
});
