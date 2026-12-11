CREATE TABLE "VisitDay" (
  "day" DATE NOT NULL,
  "hash" TEXT NOT NULL,
  "views" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "VisitDay_pkey" PRIMARY KEY ("day","hash")
);
CREATE INDEX "VisitDay_day_idx" ON "VisitDay"("day");
ALTER TABLE "VisitDay" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "VisitDay" FROM anon, authenticated;
