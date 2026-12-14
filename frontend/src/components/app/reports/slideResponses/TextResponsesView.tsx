
import { format, parseISO } from "date-fns";
import type { ParticipantResponse } from "../../../../types/responses";
import { Card, CardContent } from "../../../ui/card";
import { ScrollArea } from "../../../ui/scroll-area";
import { Clock, MessageSquare } from "lucide-react";
import { Badge } from "../../../ui/badge";
import { Avatar, AvatarFallback } from "../../../ui/avatar";

interface TextResponsesViewProps {
  responses: ParticipantResponse[];
}

export function TextResponsesView({ responses }: TextResponsesViewProps) {
  const sortedResponses = [...responses].sort(
    (a, b) => parseISO(a.timestamp).getTime() - parseISO(b.timestamp).getTime()
  );

  const getResponseText = (response: ParticipantResponse): string => {
    switch (response.slideType) {
      case "OPEN_ENDED":
      case "WORD_CLOUD":
        if ('text' in response.response) {
          return response.response.text || "Sem texto";
        }
        return "Sem texto";
      case "QUIZ":
        if ('text' in response.response) {
          return response.response.text || "Pergunta sem texto";
        }
        return "Pergunta sem texto";
      default:
        return "Resposta textual";
    }
  };

  if (sortedResponses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma resposta para este slide
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="p-4">
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {sortedResponses.map((response, index) => (
              <div key={response.id} className="relative">
                {index > 0 && (
                  <div className="absolute -top-2 left-6 right-0 h-px bg-border" />
                )}
                <div className="p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-xs">
                          {response.participantName.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <span className="text-sm font-medium">
                          {response.participantName}
                          {response.isAnonymous && (
                            <Badge variant="outline" className="ml-2 text-xs">
                              Anônimo
                            </Badge>
                          )}
                        </span>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <Clock className="h-3 w-3" />
                          {format(parseISO(response.timestamp), "dd/MM/yyyy HH:mm:ss")}
                          {response.slideType === "QUIZ" && 
                           'position' in response.response && 
                           response.response.position && (
                            <>
                              <span>•</span>
                              <MessageSquare className="h-3 w-3" />
                              <span>Pergunta #{response.response.position}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pl-9">
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {getResponseText(response)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}