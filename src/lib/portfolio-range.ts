// Split from portfolio.ts so client components don't bundle Prisma.
export const PORTFOLIO_RANGES = ["1M", "3M", "1Y", "All"] as const;
export type PortfolioRange = (typeof PORTFOLIO_RANGES)[number];
