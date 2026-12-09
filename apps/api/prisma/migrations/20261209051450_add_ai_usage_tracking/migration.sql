-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AiAdvisoryLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "taskType" TEXT NOT NULL DEFAULT 'MARKET_COMPARISON',
    "locale" TEXT NOT NULL DEFAULT 'en',
    "promptSummary" TEXT NOT NULL,
    "responseText" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "promptTokens" INTEGER NOT NULL DEFAULT 0,
    "completionTokens" INTEGER NOT NULL DEFAULT 0,
    "totalTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "isFallback" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiAdvisoryLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_AiAdvisoryLog" ("createdAt", "id", "isFallback", "locale", "modelName", "promptSummary", "responseText", "userId") SELECT "createdAt", "id", "isFallback", "locale", "modelName", "promptSummary", "responseText", "userId" FROM "AiAdvisoryLog";
DROP TABLE "AiAdvisoryLog";
ALTER TABLE "new_AiAdvisoryLog" RENAME TO "AiAdvisoryLog";
CREATE INDEX "AiAdvisoryLog_taskType_createdAt_idx" ON "AiAdvisoryLog"("taskType", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
