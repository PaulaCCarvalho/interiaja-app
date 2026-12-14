import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import type { Presentation } from "../../../../types/presentation";
import type { SessionWithMetadata } from "../../../../types/reports";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../ui/dialog";
import { Card, CardContent } from "../../../ui/card";
import { SessionStatusBadge } from "../Badges";
import { Button } from "../../../ui/button";
import { BarChart3, CalendarDays, PlayCircle, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../ui/table";
import { Badge } from "../../../ui/badge";
import { SessionDetailsModal } from "./SessionDetailsModal";

interface PresentationDetailsModalProps {
  presentation: Presentation | null;
  sessions: SessionWithMetadata[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PresentationDetailsModal({
  presentation,
  sessions,
  open,
  onOpenChange,
}: PresentationDetailsModalProps) {
  const navigate = useNavigate();
  const [selectedSession, setSelectedSession] =
    useState<SessionWithMetadata | null>(null);

  if (!presentation) return null;

  const totalParticipants = sessions.reduce(
    (acc, s) => acc + (s.participants?.length || s._count?.participants || 0),
    0,
  );
  const activeSessions = sessions.filter((s) => s.status === "ACTIVE").length;

  const totalResponses = sessions.reduce(
    (acc, s) => acc + (s.metadata?.totalResponses || 0),
    0,
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-5xl lg:max-w-6xl max-h-[90vh] overflow-y-auto bg-white shadow-xl rounded-xl">
          <DialogHeader className="pb-2 sm:pb-4">
            <DialogTitle className="text-base sm:text-xl pr-8 break-words">
              {presentation.title}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Criada em{" "}
              {format(
                parseISO(presentation.createdAt),
                "dd 'de' MMMM 'de' yyyy",
                { locale: ptBR },
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 sm:space-y-6">
            {/* Cards de métricas: 2 colunas no mobile, 4 no desktop */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              <Card className="relative overflow-hidden shadow-sm border-2 border-amber-200 bg-gradient-to-tr from-amber-50 to-amber-100">
                <CardContent className="p-3 sm:p-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-sm font-medium text-amber-700 leading-tight">
                      Total de Sessões
                    </p>
                    <div className="text-xl sm:text-3xl font-bold text-amber-900 mt-1">
                      {sessions.length}
                    </div>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-amber-200/50 rounded-lg sm:rounded-xl shrink-0">
                    <CalendarDays className="h-5 w-5 sm:h-8 sm:w-8 text-amber-800" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-sm border-2 border-emerald-200 bg-gradient-to-tr from-emerald-50 to-emerald-100">
                <CardContent className="p-3 sm:p-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-sm font-medium text-emerald-700 leading-tight">
                      Sessões Ativas
                    </p>
                    <div className="text-xl sm:text-3xl font-bold text-emerald-900 mt-1">
                      {activeSessions}
                    </div>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-emerald-200/50 rounded-lg sm:rounded-xl shrink-0">
                    <PlayCircle className="h-5 w-5 sm:h-8 sm:w-8 text-emerald-800" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-sm border-2 border-blue-200 bg-gradient-to-tr from-blue-50 to-blue-100">
                <CardContent className="p-3 sm:p-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-sm font-medium text-blue-700 leading-tight">
                      Participantes
                    </p>
                    <div className="text-xl sm:text-3xl font-bold text-blue-900 mt-1">
                      {totalParticipants}
                    </div>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-blue-200/50 rounded-lg sm:rounded-xl shrink-0">
                    <Users className="h-5 w-5 sm:h-8 sm:w-8 text-blue-800" />
                  </div>
                </CardContent>
              </Card>

              <Card className="relative overflow-hidden shadow-sm border-2 border-purple-200 bg-gradient-to-tr from-purple-50 to-purple-100">
                <CardContent className="p-3 sm:p-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-sm font-medium text-purple-700 leading-tight">
                      Total de Respostas
                    </p>
                    <div className="text-xl sm:text-3xl font-bold text-purple-900 mt-1">
                      {totalResponses}
                    </div>
                  </div>
                  <div className="p-1.5 sm:p-2 bg-purple-200/50 rounded-lg sm:rounded-xl shrink-0">
                    <BarChart3 className="h-5 w-5 sm:h-8 sm:w-8 text-purple-800" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div>
              <h3 className="font-semibold text-gray-800 mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base flex-wrap">
                <CalendarDays className="h-4 w-4 text-gray-500" />
                Sessões Realizadas
                <Badge variant="secondary" className="ml-1 sm:ml-2 text-xs">
                  {sessions.length}
                </Badge>
              </h3>

              {sessions.length === 0 ? (
                <div className="text-center py-6 sm:py-8 bg-gray-50 rounded-lg border border-dashed border-gray-200 px-4">
                  <CalendarDays className="h-8 w-8 sm:h-10 sm:w-10 mx-auto text-gray-300 mb-2" />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Nenhuma sessão realizada ainda
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <Table className="min-w-[600px]">
                      <TableHeader className="bg-gray-50">
                        <TableRow>
                          <TableHead className="w-[100px] text-xs">Código</TableHead>
                          <TableHead className="text-xs">Data</TableHead>
                          <TableHead className="text-center w-[100px] text-xs">
                            Participantes
                          </TableHead>
                          <TableHead className="text-center w-[100px] text-xs">
                            Respostas
                          </TableHead>
                          <TableHead className="text-center w-[100px] text-xs">
                            Status
                          </TableHead>
                        </TableRow>
                      </TableHeader>

                      <TableBody>
                        {sessions.map((session) => (
                          <TableRow
                            key={session.id}
                            onClick={() => setSelectedSession(session)}
                            className={`
                              cursor-pointer transition-colors
                              hover:bg-gray-50
                              ${selectedSession?.id === session.id ? "bg-amber-50" : ""}
                            `}
                          >
                            <TableCell className="font-mono">
                              <Badge className="text-xs bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-200">
                                {session.code}
                              </Badge>
                            </TableCell>

                            <TableCell className="text-gray-600 text-xs sm:text-sm whitespace-nowrap">
                              {format(
                                parseISO(session.createdAt),
                                "dd/MM/yyyy 'às' HH:mm",
                                { locale: ptBR },
                              )}
                            </TableCell>

                            <TableCell className="text-center font-medium text-xs sm:text-sm">
                              {session.participants?.length ||
                                session._count?.participants ||
                                0}
                            </TableCell>

                            <TableCell className="text-center font-medium text-xs sm:text-sm">
                              {session.metadata?.totalResponses || 0}
                            </TableCell>

                            <TableCell className="text-center">
                              <SessionStatusBadge status={session.status} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="mt-4 sm:mt-6 flex-col-reverse sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto"
            >
              Fechar
            </Button>
            <Button
              onClick={() => navigate(`/presentation/edit/${presentation.id}`)}
              className="gap-2 w-full sm:w-auto"
            >
              <PlayCircle className="h-4 w-4" />
              Ver Apresentação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SessionDetailsModal
        session={selectedSession}
        onOpenChange={() => setSelectedSession(null)}
      />
    </>
  );
}