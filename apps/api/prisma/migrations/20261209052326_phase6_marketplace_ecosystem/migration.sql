-- AlterTable
ALTER TABLE "Order" ADD COLUMN "actualRealization" REAL;
ALTER TABLE "Order" ADD COLUMN "estimatedRealization" REAL;

-- CreateTable
CREATE TABLE "BuyerRequirement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyerId" TEXT NOT NULL,
    "commodityId" TEXT NOT NULL,
    "requiredGrade" TEXT NOT NULL DEFAULT 'A',
    "minQuantity" REAL NOT NULL,
    "maxQuantity" REAL,
    "unit" TEXT NOT NULL DEFAULT 'QUINTAL',
    "deliveryDistrict" TEXT NOT NULL,
    "deliveryState" TEXT NOT NULL,
    "deliveryPreferences" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuyerRequirement_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "BuyerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuyerRequirement_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProduceContribution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "poolId" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "commodityId" TEXT NOT NULL,
    "grade" TEXT NOT NULL DEFAULT 'A',
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'QUINTAL',
    "collectionStatus" TEXT NOT NULL DEFAULT 'PLEDGED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProduceContribution_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "CollectivePool" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProduceContribution_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "FarmerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProduceContribution_commodityId_fkey" FOREIGN KEY ("commodityId") REFERENCES "Commodity" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_BuyerOffer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyerId" TEXT NOT NULL,
    "sellingRequestId" TEXT,
    "poolId" TEXT,
    "grade" TEXT NOT NULL DEFAULT 'A',
    "offeredPricePerUnit" REAL NOT NULL,
    "quantity" REAL NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'QUINTAL',
    "deliveryConditions" TEXT,
    "validUntil" DATETIME,
    "applicableCosts" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuyerOffer_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "BuyerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuyerOffer_sellingRequestId_fkey" FOREIGN KEY ("sellingRequestId") REFERENCES "SellingRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuyerOffer_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "CollectivePool" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_BuyerOffer" ("buyerId", "createdAt", "id", "notes", "offeredPricePerUnit", "poolId", "quantity", "sellingRequestId", "status", "unit", "updatedAt") SELECT "buyerId", "createdAt", "id", "notes", "offeredPricePerUnit", "poolId", "quantity", "sellingRequestId", "status", "unit", "updatedAt" FROM "BuyerOffer";
DROP TABLE "BuyerOffer";
ALTER TABLE "new_BuyerOffer" RENAME TO "BuyerOffer";
CREATE INDEX "BuyerOffer_status_idx" ON "BuyerOffer"("status");
CREATE INDEX "BuyerOffer_buyerId_idx" ON "BuyerOffer"("buyerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "BuyerRequirement_commodityId_isActive_idx" ON "BuyerRequirement"("commodityId", "isActive");

-- CreateIndex
CREATE INDEX "ProduceContribution_poolId_farmerId_idx" ON "ProduceContribution"("poolId", "farmerId");
