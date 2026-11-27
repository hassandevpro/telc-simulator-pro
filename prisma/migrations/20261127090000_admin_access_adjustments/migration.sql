-- CreateTable
CREATE TABLE "AccessAdjustment" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "paymentRef" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "credits" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "planBefore" TEXT NOT NULL,
    "planExpiresBefore" TIMESTAMP(3),
    "planAfter" TEXT NOT NULL,
    "planExpiresAfter" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccessAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccessAdjustment_requestId_key" ON "AccessAdjustment"("requestId");

-- CreateIndex
CREATE INDEX "AccessAdjustment_paymentRef_idx" ON "AccessAdjustment"("paymentRef");

-- CreateIndex
CREATE INDEX "AccessAdjustment_userId_idx" ON "AccessAdjustment"("userId");

