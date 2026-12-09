-- EkomX marketplace link + last known tracking on orders
ALTER TABLE "Order" ADD COLUMN "ekomxOrderId" INTEGER;
ALTER TABLE "Order" ADD COLUMN "ekomxStatus" TEXT;
ALTER TABLE "Order" ADD COLUMN "ekomxTrackingUrl" TEXT;
ALTER TABLE "Order" ADD COLUMN "ekomxSyncedAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "Order_ekomxOrderId_key" ON "Order"("ekomxOrderId");
