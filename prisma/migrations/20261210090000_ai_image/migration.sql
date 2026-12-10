-- Marks AI-rendered product illustrations so the storefront can label them
ALTER TABLE "ProductImage" ADD COLUMN "aiImage" BOOLEAN NOT NULL DEFAULT false;
