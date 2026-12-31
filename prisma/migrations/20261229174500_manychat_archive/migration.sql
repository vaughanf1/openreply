CREATE TABLE "ManychatArchive" (
  "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE,
  kind TEXT NOT NULL,
  source TEXT NOT NULL,
  payload JSONB NOT NULL,
  PRIMARY KEY ("workspaceId",kind,source)
);
