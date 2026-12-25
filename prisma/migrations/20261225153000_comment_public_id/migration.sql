-- Add opaque public comment ids (new installs may also use prisma db push).
ALTER TABLE "BlogComment" ADD COLUMN "publicId" TEXT;

UPDATE "BlogComment"
SET "publicId" = lower(
  hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-' ||
  '4' || substr(hex(randomblob(2)), 2) || '-' ||
  substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' ||
  hex(randomblob(6))
)
WHERE "publicId" IS NULL;

CREATE UNIQUE INDEX "BlogComment_publicId_key" ON "BlogComment"("publicId");