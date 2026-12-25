-- CreateTable
CREATE TABLE "AnalyticsRateLimit" (
    "bucketKey" TEXT NOT NULL PRIMARY KEY,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" DATETIME NOT NULL
);