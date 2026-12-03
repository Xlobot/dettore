// mockData.ts — Simulated financial data for Shopify, Xero, QuickBooks

export type Transaction = {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: 'revenue' | 'expense' | 'refund';
  source: 'Shopify' | 'Xero' | 'QuickBooks' | 'Internal';
  status: 'completed' | 'pending' | 'failed';
};

export type MonthlyData = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
  cashFlow: number;
};

export type KPI = {
  label: string;
  value: string;
  delta: number;
  trend: number[];
  unit: string;
  color: string;
};

export type Integration = {
  id: string;
  name: 'Shopify' | 'Xero' | 'QuickBooks';
  status: 'connected' | 'disconnected' | 'syncing';
  lastSync: string;
  recordsSynced: number;
  icon: string;
  color: string;
  description: string;
};

export const transactions: Transaction[] = [
  { id: 'txn-001', date: '2025-05-30', description: 'Shopify Store Sales - Batch 42', amount: 12450.00, category: 'revenue', source: 'Shopify', status: 'completed' },
  { id: 'txn-002', date: '2025-05-29', description: 'AWS Infrastructure Invoice', amount: -3200.00, category: 'expense', source: 'QuickBooks', status: 'completed' },
  { id: 'txn-003', date: '2025-05-28', description: 'Customer Refund - Order #A2291', amount: -340.00, category: 'refund', source: 'Shopify', status: 'completed' },
  { id: 'txn-004', date: '2025-05-28', description: 'B2B Contract Revenue - Nexus Corp', amount: 28000.00, category: 'revenue', source: 'Xero', status: 'completed' },
  { id: 'txn-005', date: '2025-05-27', description: 'Marketing Campaign - Google Ads', amount: -5600.00, category: 'expense', source: 'QuickBooks', status: 'completed' },
  { id: 'txn-006', date: '2025-05-26', description: 'Shopify App Subscription Revenue', amount: 8900.00, category: 'revenue', source: 'Shopify', status: 'completed' },
  { id: 'txn-007', date: '2025-05-25', description: 'Payroll - Engineering Team', amount: -42000.00, category: 'expense', source: 'QuickBooks', status: 'completed' },
  { id: 'txn-008', date: '2025-05-24', description: 'Consulting Services Invoice', amount: 15000.00, category: 'revenue', source: 'Xero', status: 'pending' },
  { id: 'txn-009', date: '2025-05-23', description: 'Office Supplies & Equipment', amount: -1250.00, category: 'expense', source: 'QuickBooks', status: 'completed' },
  { id: 'txn-010', date: '2025-05-22', description: 'Shopify Flash Sale Revenue', amount: 19800.00, category: 'revenue', source: 'Shopify', status: 'completed' },
  { id: 'txn-011', date: '2025-05-21', description: 'SaaS Platform License Fee', amount: -2100.00, category: 'expense', source: 'Xero', status: 'completed' },
  { id: 'txn-012', date: '2025-05-20', description: 'Enterprise API Access - Orion Ltd', amount: 45000.00, category: 'revenue', source: 'Xero', status: 'completed' },
  { id: 'txn-013', date: '2025-05-19', description: 'Legal & Compliance Services', amount: -6800.00, category: 'expense', source: 'QuickBooks', status: 'completed' },
  { id: 'txn-014', date: '2025-05-18', description: 'Shopify Weekend Revenue', amount: 7620.00, category: 'revenue', source: 'Shopify', status: 'completed' },
  { id: 'txn-015', date: '2025-05-17', description: 'Stripe Processing Fees', amount: -890.00, category: 'expense', source: 'Internal', status: 'completed' },
];

export const monthlyData: MonthlyData[] = [
  { month: 'Jan', revenue: 98000, expenses: 62000, profit: 36000, cashFlow: 31000 },
  { month: 'Feb', revenue: 112000, expenses: 67000, profit: 45000, cashFlow: 38000 },
  { month: 'Mar', revenue: 105000, expenses: 70000, profit: 35000, cashFlow: 29000 },
  { month: 'Apr', revenue: 128000, expenses: 73000, profit: 55000, cashFlow: 48000 },
  { month: 'May', revenue: 143000, expenses: 78000, profit: 65000, cashFlow: 57000 },
  { month: 'Jun', revenue: 158000, expenses: 81000, profit: 77000, cashFlow: 68000 },
  { month: 'Jul', revenue: 147000, expenses: 83000, profit: 64000, cashFlow: 55000 },
  { month: 'Aug', revenue: 162000, expenses: 85000, profit: 77000, cashFlow: 69000 },
  { month: 'Sep', revenue: 175000, expenses: 88000, profit: 87000, cashFlow: 79000 },
  { month: 'Oct', revenue: 188000, expenses: 90000, profit: 98000, cashFlow: 88000 },
  { month: 'Nov', revenue: 210000, expenses: 94000, profit: 116000, cashFlow: 105000 },
  { month: 'Dec', revenue: 234000, expenses: 98000, profit: 136000, cashFlow: 121000 },
];

export const kpiData: KPI[] = [
  {
    label: 'Monthly Revenue',
    value: '$234,000',
    delta: 11.4,
    trend: [98000, 112000, 105000, 128000, 143000, 158000, 147000, 162000, 175000, 188000, 210000, 234000],
    unit: '$',
    color: '#f59e0b',
  },
  {
    label: 'Net Profit',
    value: '$136,000',
    delta: 17.2,
    trend: [36000, 45000, 35000, 55000, 65000, 77000, 64000, 77000, 87000, 98000, 116000, 136000],
    unit: '$',
    color: '#4cc38a',
  },
  {
    label: 'Monthly Expenses',
    value: '$98,000',
    delta: -4.3,
    trend: [62000, 67000, 70000, 73000, 78000, 81000, 83000, 85000, 88000, 90000, 94000, 98000],
    unit: '$',
    color: '#e5484d',
  },
  {
    label: 'Cash Flow',
    value: '$121,000',
    delta: 15.2,
    trend: [31000, 38000, 29000, 48000, 57000, 68000, 55000, 69000, 79000, 88000, 105000, 121000],
    unit: '$',
    color: '#a3a9b8',
  },
  {
    label: 'Profit Margin',
    value: '58.1%',
    delta: 3.1,
    trend: [36.7, 40.2, 33.3, 43.0, 45.5, 48.7, 43.5, 47.5, 49.7, 52.1, 55.2, 58.1],
    unit: '%',
    color: '#fbbf24',
  },
  {
    label: 'Burn Rate',
    value: '$98K/mo',
    delta: -2.1,
    trend: [62, 67, 70, 73, 78, 81, 83, 85, 88, 90, 94, 98],
    unit: 'K',
    color: '#7a8296',
  },
];

export const integrations: Integration[] = [
  {
    id: 'shopify',
    name: 'Shopify',
    status: 'connected',
    lastSync: '2 minutes ago',
    recordsSynced: 14823,
    icon: 'SH',
    color: '#4cc38a',
    description: 'E-commerce sales, orders, refunds, and inventory tracking.',
  },
  {
    id: 'xero',
    name: 'Xero',
    status: 'connected',
    lastSync: '15 minutes ago',
    recordsSynced: 8241,
    icon: 'XR',
    color: '#f59e0b',
    description: 'Invoices, payroll, expenses, and reconciliation data.',
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks',
    status: 'syncing',
    lastSync: 'In progress...',
    recordsSynced: 21056,
    icon: 'QB',
    color: '#a3a9b8',
    description: 'Full accounting suite — bills, taxes, payroll, and reports.',
  },
];

export const financialSummary = {
  totalAssets: 1_240_000,
  totalLiabilities: 320_000,
  netWorth: 920_000,
  runway: 18, // months
  burnRate: 98000,
  mrr: 234000,
  arr: 2_808_000,
  customerCount: 1842,
  churnRate: 2.3,
  ltv: 4800,
  cac: 320,
};

export const chatbotResponses: Record<string, string> = {
  default: `I'm your **Dettore AI Finance Assistant**. I can help you with:

- 📊 **Revenue & expense analysis**
- 📈 **Profit & Loss forecasting**
- 💰 **Cash flow optimization**
- 🔗 **Integration insights** (Shopify, Xero, QuickBooks)
- 📉 **KPI trend analysis**

What would you like to explore today?`,
  forecast: `## P&L Forecast — Next 3 Months

Based on your historical growth rate of **11.4% MoM** and seasonal factors:

| Month | Revenue | Expenses | Net Profit |
|-------|---------|----------|------------|
| Jan   | $260K   | $103K    | $157K      |
| Feb   | $289K   | $107K    | $182K      |
| Mar   | $321K   | $112K    | $209K      |

**Key Insights:**
- Revenue is projected to grow **37% QoQ**
- Profit margins should reach **65%** by March
- Cash runway extends to **24 months** at current burn rate

*Confidence interval: 85% based on 12-month historical data.*`,
  shopify: `## Shopify Integration Summary

Your **Shopify** store has been synced successfully:

- 🛍️ **14,823 orders** synced
- 💵 **$456,280** in gross sales this month
- 🔄 **$12,400** in refunds processed
- 📦 **98.2%** fulfillment rate

**Top performing categories:**
1. Electronics — $142K
2. Apparel — $98K  
3. Home & Garden — $76K

Last sync: **2 minutes ago**`,
  expenses: `## Expense Breakdown — Current Month

Total Expenses: **$98,000**

| Category | Amount | % of Total |
|----------|--------|------------|
| Payroll | $42,000 | 42.9% |
| Marketing | $18,500 | 18.9% |
| Infrastructure | $12,200 | 12.4% |
| Legal & Compliance | $8,400 | 8.6% |
| SaaS Tools | $7,100 | 7.2% |
| Other | $9,800 | 10.0% |

**Recommendation:** Marketing spend is above industry average (15%). Consider A/B testing campaign efficiency.`,
  cashflow: `## Cash Flow Analysis

**Current Month:** $121,000 net cash flow ✅

**Trend:**
- 3-month avg: **$84,000/month**
- 6-month avg: **$72,000/month**
- YoY growth: **+290%**

**Upcoming obligations:**
- Payroll (Jun 1): $42,000
- AWS Annual Renewal (Jun 15): $38,400
- Tax Quarterly (Jun 30): $24,500

**Projected end-of-month balance:** $847,200`,
};
