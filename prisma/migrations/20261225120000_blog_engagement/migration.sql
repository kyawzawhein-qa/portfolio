-- Blog reactions (one emoji per visitor per post slug)
CREATE TABLE "BlogReaction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "postSlug" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "BlogReaction_postSlug_visitorId_key" ON "BlogReaction"("postSlug", "visitorId");
CREATE INDEX "BlogReaction_postSlug_idx" ON "BlogReaction"("postSlug");

-- Blog comments (moderated)
CREATE TABLE "BlogComment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "postSlug" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "visitorId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "BlogComment_postSlug_approved_idx" ON "BlogComment"("postSlug", "approved");
CREATE INDEX "BlogComment_approved_createdAt_idx" ON "BlogComment"("approved", "createdAt");