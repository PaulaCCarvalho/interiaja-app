import { format, parseISO } from "date-fns";
import { Users, MessageSquare, Eye } from "lucide-react";
import type { SessionWithMetadata } from "../../../../types/reports";
import type { Presentation } from "../../../../types/presentation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../ui/table";
import { SessionStatusBadge } from "../Badges";
import { Button } from "../../../ui/button";
import { Badge } from "../../../ui/badge";

interface SessionsTableProps {
  sessions: SessionWithMetadata[];
  presentations: Presentation[];
  onSelectSession: (session: SessionWithMetadata) => void;
}

export function SessionsTable({
  sessions,
  presentations,
  onSelectSession,
}: SessionsTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Apresentação</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Data de Início</TableHead>
            <TableHead>Data de Término</TableHead>
            <TableHead>Participantes</TableHead>
            <TableHead>Respostas</TableHead>
            <TableHead>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((session) => {
            const presentation = presentations.find(
              (p) => p.id === session.presentationId,
            );
            return (
              <TableRow
                key={session.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => onSelectSession(session)}
              >
                <TableCell className="font-mono font-medium">
                  <Badge className="text-sm bg-amber-800 text-white">
                    {session.code}
                  </Badge>
                </TableCell>
                <TableCell>
                  {presentation?.title || "Apresentação não encontrada"}
                </TableCell>
                <TableCell>
                  <SessionStatusBadge status={session.status} />
                </TableCell>
                <TableCell>
                  {format(parseISO(session.createdAt), "dd/MM/yyyy HH:mm")}
                </TableCell>
                <TableCell>
                  {session.endedAt
                    ? format(parseISO(session.endedAt), "dd/MM/yyyy HH:mm")
                    : "-"}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    {session.participants?.length || 0}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    {session.metadata?.totalResponses || 0}
                  </div>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSession(session);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
