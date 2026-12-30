-- CreateTable
CREATE TABLE "AnalyticsPageview" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "day" TEXT NOT NULL,
    "visitorHash" TEXT NOT NULL,
    "sessionKey" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "postSlug" TEXT,
    "referrer" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmTerm" TEXT,
    "utmContent" TEXT,
    "country" TEXT,
    "region" TEXT,
    "city" TEXT,
    "deviceType" TEXT,
    "osName" TEXT,
    "browserName" TEXT,
    "language" TEXT,
    "durationMs" INTEGER,
    "isLanding" BOOLEAN NOT NULL DEFAULT false,
    "isExit" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "AnalyticsDailyRollup" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "day" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "pageviews" INTEGER NOT NULL DEFAULT 0,
    "visitors" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "AnalyticsGscCache" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cacheKey" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "AnalyticsPageview_day_occurredAt_idx" ON "AnalyticsPageview"("day", "occurredAt");

-- CreateIndex
CREATE INDEX "AnalyticsPageview_day_path_idx" ON "AnalyticsPageview"("day", "path");

-- CreateIndex
CREATE INDEX "AnalyticsPageview_day_postSlug_idx" ON "AnalyticsPageview"("day", "postSlug");

-- CreateIndex
CREATE INDEX "AnalyticsPageview_day_visitorHash_idx" ON "AnalyticsPageview"("day", "visitorHash");

-- CreateIndex
CREATE INDEX "AnalyticsPageview_occurredAt_idx" ON "AnalyticsPageview"("occurredAt");

-- CreateIndex
CREATE INDEX "AnalyticsDailyRollup_day_idx" ON "AnalyticsDailyRollup"("day");

-- CreateIndex
CREATE UNIQUE INDEX "AnalyticsDailyRollup_day_dimension_value_key" ON "AnalyticsDailyRollup"("day", "dimension", "value");

-- CreateIndex
CREATE UNIQUE INDEX "AnalyticsGscCache_cacheKey_key" ON "AnalyticsGscCache"("cacheKey");