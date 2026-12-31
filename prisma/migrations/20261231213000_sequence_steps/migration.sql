-- Reply-driven conversation steps after the follow-up DM.
ALTER TABLE "Automation" ADD COLUMN "sequenceSteps" JSONB;

CREATE TABLE "SequenceState" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "automationId" TEXT NOT NULL,
    "instagramAccountId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nextPosition" INTEGER NOT NULL DEFAULT 0,
    "lastMessageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SequenceState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SequenceState_automationId_userId_key" ON "SequenceState"("automationId", "userId");
CREATE INDEX "SequenceState_instagramAccountId_userId_idx" ON "SequenceState"("instagramAccountId", "userId");

ALTER TABLE "SequenceState" ADD CONSTRAINT "SequenceState_automationId_fkey" FOREIGN KEY ("automationId") REFERENCES "Automation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
