import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Badge } from "../../../ui/badge";
import { Avatar, AvatarFallback } from "../../../ui/avatar";
import { Clock, Trophy } from "lucide-react";

interface RankingResponse {
  id: string;
  participantId: string;
  participantName: string;
  isAnonymous: boolean;
  slideId: string;
  slideType: "RANKING";
  question: string;
  timestamp: string;
  response: {
    type: "ranking";
    itemId: string;
    item: {
      id: string;
      text: string;
    };
    position: number;
  };
}

interface RankingResponsesViewProps {
  responses: RankingResponse[];
}

export function RankingResponsesView({ responses }: RankingResponsesViewProps) {
  if (!responses || responses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhum ranking para este slide
      </div>
    );
  }

  const groupedByParticipant = responses.reduce((acc, response) => {
    const participantId = response.participantId;
    
    if (!acc[participantId]) {
      acc[participantId] = {
        participantId,
        participantName: response.participantName,
        isAnonymous: response.isAnonymous,
        rankings: [],
        timestamp: response.timestamp,
      };
    }
    
    acc[participantId].rankings.push({
      itemId: response.response.itemId,
      itemText: response.response.item?.text || "Item",
      position: response.response.position,
    });
    
    return acc;
  }, {} as Record<string, {
    participantId: string;
    participantName: string;
    isAnonymous: boolean;
    rankings: Array<{
      itemId: string;
      itemText: string;
      position: number;
    }>;
    timestamp: string;
  }>);

  const groupedData = Object.values(groupedByParticipant).sort(
    (a, b) => parseISO(b.timestamp).getTime() - parseISO(a.timestamp).getTime()
  );

  return (
    <div className="space-y-4">
      {groupedData.map((participant) => {
        const sortedRankings = [...participant.rankings].sort((a, b) => a.position - b.position);
        
        return (
          <Card key={participant.participantId}>
            <CardHeader className="py-3 bg-muted/30 flex flex-row items-center justify-between">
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
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {format(parseISO(participant.timestamp), "dd/MM/yyyy HH:mm:ss")}
              </span>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {sortedRankings.map((item) => (
                  <div
                    key={item.itemId}
                    className="flex items-center gap-3 p-2 rounded-lg border bg-card"
                  >
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                      ${item.position === 1 ? 'bg-yellow-100 text-yellow-700' :
                        item.position === 2 ? 'bg-gray-100 text-gray-700' :
                        item.position === 3 ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-50 text-blue-700'}
                    `}>
                      #{item.position}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.itemText}</p>
                    </div>
                    {item.position === 1 && (
                      <Trophy className="h-4 w-4 text-yellow-500" />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}