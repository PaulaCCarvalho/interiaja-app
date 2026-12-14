import type { Presentation } from "../../../../types/presentation";
import type { SessionWithMetadata } from "../../../../types/reports";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../ui/card";
import { SessionsTable } from "./SessionsTable";

interface SessionsTabProps {
  sessions: SessionWithMetadata[];
  presentations: Presentation[];
  onSelectSession: (session: SessionWithMetadata) => void;
}

export function SessionsTab({ sessions, presentations, onSelectSession }: SessionsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Todas as Sessões</CardTitle>
        <CardDescription>{sessions.length} sessões encontradas</CardDescription>
      </CardHeader>
      <CardContent>
        <SessionsTable sessions={sessions} presentations={presentations} onSelectSession={onSelectSession} />
      </CardContent>
    </Card>
  );
}