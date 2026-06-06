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
  historicalRevenue: number[],
  historicalExpenses: number[],
  params: ForecastParams
): ForecastPoint[] {
  const {
    growthRate,
    expenseGrowthRate,
    seasonalFactor,
    months,
    baseRevenue,
    baseExpenses,
  } = params;

  const revRegression = linearRegression(historicalRevenue);
  const expRegression = linearRegression(historicalExpenses);

  const result: ForecastPoint[] = [];
  const currentMonthIndex = new Date().getMonth(); // 0-based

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
 */
export function combineHistoricalAndForecast(
  historical: { month: string; revenue: number; expenses: number; profit: number; cashFlow: number }[],
  forecast: ForecastPoint[]
): ForecastPoint[] {
  const historicalPoints: ForecastPoint[] = historical.map((d) => ({
    ...d,
    isProjected: false,
  }));
  return [...historicalPoints, ...forecast];
}

/**
 * Calculate key forecast metrics summary.
 */
export function calculateForecastSummary(forecast: ForecastPoint[]) {
  const totalRevenue = forecast.reduce((sum, f) => sum + f.revenue, 0);
  const totalExpenses = forecast.reduce((sum, f) => sum + f.expenses, 0);
  const totalProfit = forecast.reduce((sum, f) => sum + f.profit, 0);
  const avgMargin = ((totalProfit / totalRevenue) * 100).toFixed(1);
  const peakMonth = forecast.reduce((max, f) => (f.profit > max.profit ? f : max), forecast[0]);

  return {
    totalRevenue,
    totalExpenses,
    totalProfit,
    avgMargin,
    peakMonth: peakMonth?.month ?? 'N/A',
    peakProfit: peakMonth?.profit ?? 0,
  };
}
