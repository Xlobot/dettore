// prediction.ts — P&L Forecasting algorithms using linear regression + seasonal scaling

export type ForecastPoint = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
  cashFlow: number;
  isProjected: boolean;
};

export type ForecastParams = {
  growthRate: number;       // e.g. 0.114 for 11.4%
  expenseGrowthRate: number; // e.g. 0.04 for 4%
  seasonalFactor: number;   // 0.5 = low seasonal, 1.5 = high seasonal
  months: number;           // number of months to forecast
  baseRevenue: number;
  baseExpenses: number;
  startMonthIndex?: number; // 0-based month index of the last historical point
};

// Seasonal multipliers (index 0 = January)
const SEASONAL_WEIGHTS = [0.82, 0.78, 0.88, 0.94, 1.02, 1.08, 0.97, 1.05, 1.12, 1.18, 1.28, 1.42];
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Linear regression over an array of values.
 * Returns slope and intercept.
 */
export function linearRegression(values: number[]): { slope: number; intercept: number } {
  const n = values.length;
  if (n === 0) {
    return { slope: 0, intercept: 0 };
  }
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += (i - xMean) ** 2;
  }

  const slope = denominator !== 0 ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;
  return { slope, intercept };
}

/**
 * Generate forecast data for future months.
 */
export function generateForecast(
  _historicalRevenue: number[],
  _historicalExpenses: number[],
  params: ForecastParams
): ForecastPoint[] {
  const {
    growthRate,
    expenseGrowthRate,
    seasonalFactor,
    months,
    baseRevenue,
    baseExpenses,
    startMonthIndex,
  } = params;

  if (months <= 0) {
    return [];
  }

  const result: ForecastPoint[] = [];
  const currentMonthIndex = typeof startMonthIndex === 'number'
    ? ((startMonthIndex % 12) + 12) % 12
    : new Date().getMonth(); // 0-based

  for (let i = 1; i <= months; i++) {
    const monthIndex = (currentMonthIndex + i) % 12;
    const label = MONTH_LABELS[monthIndex];
    const seasonalMultiplier = 1 + (SEASONAL_WEIGHTS[monthIndex] - 1) * seasonalFactor;

    // Compound growth with seasonal factor
    const projRevenue = Math.round(
      baseRevenue * Math.pow(1 + growthRate, i) * seasonalMultiplier
    );
    const projExpenses = Math.round(
      baseExpenses * Math.pow(1 + expenseGrowthRate, i)
    );
    const projProfit = projRevenue - projExpenses;
    const projCashFlow = Math.round(projProfit * 0.88); // ~12% working capital buffer

    result.push({
      month: label,
      revenue: projRevenue,
      expenses: projExpenses,
      profit: projProfit,
      cashFlow: projCashFlow,
      isProjected: true,
    });
  }

  return result;
}

/**
 * Combine historical + forecast data for chart rendering.
 * Disambiguates duplicate month labels so Recharts category axes and reference lines match the exact period.
 */
export function combineHistoricalAndForecast(
  historical: { month: string; revenue: number; expenses: number; profit: number; cashFlow: number }[],
  forecast: ForecastPoint[]
): ForecastPoint[] {
  const seen = new Set<string>();
  const historicalPoints: ForecastPoint[] = historical.map((d) => {
    seen.add(d.month);
    return {
      ...d,
      isProjected: false,
    };
  });

  const forecastPoints: ForecastPoint[] = forecast.map((d) => {
    let label = d.month;
    if (seen.has(label)) {
      let suffix = 1;
      while (seen.has(`${d.month} +${suffix}y`)) {
        suffix++;
      }
      label = `${d.month} +${suffix}y`;
    }
    seen.add(label);
    return {
      ...d,
      month: label,
    };
  });

  return [...historicalPoints, ...forecastPoints];
}

/**
 * Calculate key forecast metrics summary.
 */
export function calculateForecastSummary(forecast: ForecastPoint[]) {
  if (forecast.length === 0) {
    return {
      totalRevenue: 0,
      totalExpenses: 0,
      totalProfit: 0,
      avgMargin: '0.0',
      peakMonth: 'N/A',
      peakProfit: 0,
    };
  }

  const totalRevenue = forecast.reduce((sum, f) => sum + f.revenue, 0);
  const totalExpenses = forecast.reduce((sum, f) => sum + f.expenses, 0);
  const totalProfit = forecast.reduce((sum, f) => sum + f.profit, 0);
  const avgMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';
  const peakMonth = forecast.reduce((max, f) => (f.profit > max.profit ? f : max), forecast[0]);

  return {
    totalRevenue,
    totalExpenses,
    totalProfit,
    avgMargin,
    peakMonth: peakMonth.month,
    peakProfit: peakMonth.profit,
  };
}
