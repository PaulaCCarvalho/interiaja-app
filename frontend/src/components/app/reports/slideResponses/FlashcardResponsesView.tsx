import { format, parseISO } from "date-fns";
import type { GroupedFlashcardResponse } from "../../../../types/responses";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Badge } from "../../../ui/badge";
import { ScrollArea } from "../../../ui/scroll-area";
import { Avatar, AvatarFallback } from "../../../ui/avatar";
import { Brain, Clock, Target, Zap } from "lucide-react";

interface FlashcardResponsesViewProps {
  data: GroupedFlashcardResponse[];
}

const comprehensionLevelLabels = {
  REVIEW: { label: "Revisar", color: "bg-orange-100 text-orange-700", icon: Brain },
  REVIEW_BETTER: { label: "Revisar melhor", color: "bg-yellow-100 text-yellow-700", icon: Zap },
  MASTERED: { label: "Dominado", color: "bg-green-100 text-green-700", icon: Target },
};

export function FlashcardResponsesView({ data }: FlashcardResponsesViewProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma resposta de flashcard para este slide
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data.map((flashcard) => (
        <Card key={flashcard.flashcardId} className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Flashcard: {flashcard.flashcardFront}</span>
              <Badge variant="outline" className="ml-2">
                {flashcard.responses.length} respostas
              </Badge>
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {flashcard.flashcardBack}
            </p>
          </CardHeader>
          <CardContent className="p-4">
            <ScrollArea className="h-full pr-4">
              <div className="space-y-3">
                {flashcard.responses.map((response, idx) => {
                  const level = response.comprehensionLevel as keyof typeof comprehensionLevelLabels;
                  const levelInfo = comprehensionLevelLabels[level] || comprehensionLevelLabels.REVIEW;
                  const Icon = levelInfo.icon;
                  
                  return (
                    <div key={idx} className="p-3 rounded-lg border bg-card">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs">
                              {response.participantName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">
                            {response.participantName}
                            {response.isAnonymous && (
                              <Badge variant="outline" className="ml-2 text-xs">
                                Anônimo
                              </Badge>
                            )}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(parseISO(response.timestamp), "dd/MM/yyyy HH:mm:ss")}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-3 pl-8">
                        <Badge className={levelInfo.color}>
                          <Icon className="h-3 w-3 mr-1" />
                          {levelInfo.label}
                        </Badge>
                        {response.responseTime && (
                          <span className="text-xs text-muted-foreground">
                            Tempo: {(response.responseTime / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}