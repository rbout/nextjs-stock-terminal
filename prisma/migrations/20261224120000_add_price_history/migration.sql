-- CreateEnum
CREATE TYPE "PriceInterval" AS ENUM ('DAILY', 'WEEKLY');

-- CreateTable
CREATE TABLE "PriceHistory" (
    "symbol" TEXT NOT NULL,
    "interval" "PriceInterval" NOT NULL,
    "points" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceHistory_pkey" PRIMARY KEY ("symbol","interval")
);
