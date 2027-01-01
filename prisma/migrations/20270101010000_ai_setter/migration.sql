-- AI setter: a per-campaign switch that lets a model write the replies after
-- the follow-up question, instead of the fixed sequence steps.
ALTER TABLE "Automation" ADD COLUMN "aiSetter" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Automation" ADD COLUMN "aiSetterBrief" TEXT;
ALTER TABLE "SequenceState" ADD COLUMN "aiTranscript" JSONB;
ALTER TABLE "SequenceState" ADD COLUMN "aiStatus" TEXT;
