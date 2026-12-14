import { format, parseISO } from "date-fns";
import type { GroupedParticipantScale } from "../../../../types/responses";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Avatar, AvatarFallback } from "../../../ui/avatar";
import { Badge } from "../../../ui/badge";
import { ScrollArea } from "../../../ui/scroll-area";
import { Clock } from "lucide-react";
import { Progress } from "../../../ui/progress";

interface ScaleResponsesViewProps {
  data: GroupedParticipantScale[];
  scaleRange?: { min: number; max: number; minLabel?: string; maxLabel?: string };
}

export function ScaleResponsesView({ data, scaleRange = { min: 0, max: 4 } }: ScaleResponsesViewProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma resposta de escala para este slide
      </div>
    );
  }

  const totalRange = scaleRange.max - scaleRange.min;

  return (
    <div className="space-y-4">
      {data.map((participant) => (
        <Card key={participant.participantId}>
          <CardHeader className="py-3 bg-muted/30">
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {participant.participantName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <CardTitle className="text-sm font-medium">
                {participant.participantName}
                {participant.isAnonymous && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    Anônimo
                  </Badge>
                )}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <ScrollArea className="h-full pr-4">
              <div className="space-y-4">
                {participant.responses.map((response, idx) => {
                  const percentage = ((response.value - scaleRange.min) / totalRange) * 100;
                  
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{response.optionText}</span>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(parseISO(response.timestamp), "HH:mm:ss")}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-8">
                          {scaleRange.min}
                        </span>
                        <Progress value={percentage} className="h-2 flex-1" />
                        <span className="text-xs text-muted-foreground w-8 text-right">
                          {scaleRange.max}
                        </span>
                      </div>
                      
                      <div className="flex justify-center">
                        <Badge variant="secondary" className="text-sm">
                          Resposta enviada: {response.value}
                        </Badge>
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