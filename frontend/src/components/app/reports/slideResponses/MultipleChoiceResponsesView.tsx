import { format, parseISO } from "date-fns";
import type { MultipleChoiceResponse } from "../../../../types/responses";
import { ScrollArea } from "../../../ui/scroll-area";
import { Avatar, AvatarFallback } from "../../../ui/avatar";
import { Badge } from "../../../ui/badge";
import { CheckCircle, Clock, XCircle } from "lucide-react";

interface MultipleChoiceResponsesViewProps {
  responses: MultipleChoiceResponse[];
  correctOptionId?: string;
}

export function MultipleChoiceResponsesView({
  responses,
  correctOptionId,
}: MultipleChoiceResponsesViewProps) {
  // Ordenar por timestamp
  const sortedResponses = [...responses].sort(
    (a, b) => parseISO(a.timestamp).getTime() - parseISO(b.timestamp).getTime(),
  );

  const getOptionText = (response: MultipleChoiceResponse): string => {
    if (response.response.option) {
      return response.response.option.text;
    }
    return "Opção selecionada";
  };

  const isCorrect = (response: MultipleChoiceResponse): boolean => {
    if (!correctOptionId) return false;

    if (Array.isArray(response.response.optionId)) {
      return response.response.optionId.includes(correctOptionId);
    }
    return response.response.optionId === correctOptionId;
  };

  if (sortedResponses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Nenhuma resposta para este slide
      </div>
    );
  }

  return (
    <ScrollArea className="h-full pr-4">
      <div className="space-y-3">
        {sortedResponses.map((response) => {
          const correct = isCorrect(response);
          const optionText = getOptionText(response);

          return (
            <div
              key={response.id}
              className={`
                    p-4 rounded-lg border transition-colors
                    ${
                      correctOptionId
                        ? correct
                          ? "border-green-200 bg-green-50/50 dark:bg-green-950/10"
                          : "border-red-200 bg-red-50/50 dark:bg-red-950/10"
                        : "bg-card"
                    }
                  `}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-xs">
                      {response.participantName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-medium">
                      {response.participantName}
                      {response.isAnonymous && (
                        <Badge variant="outline" className="ml-2 text-xs">
                          Anônimo
                        </Badge>
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                  <Clock className="h-3 w-3" />
                  {format(parseISO(response.timestamp), "dd/MM/yyyy HH:mm:ss")}
                </div>

                {correctOptionId && (
                  <Badge
                    className={
                      correct
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }
                  >
                    {correct ? (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Acertou
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3 w-3 mr-1" />
                        Errou
                      </>
                    )}
                  </Badge>
                )}
              </div>

              <div className="pl-9 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    Opção selecionada:
                  </span>
                  <Badge variant="outline" className="text-sm">
                    {optionText}
                  </Badge>
                </div>

                {Array.isArray(response.response.optionId) && (
                  <Badge variant="outline" className="text-xs">
                    {response.response.optionId.length} opções selecionadas
                  </Badge>
                )}

                {response.response.text && (
                  <p className="text-xs text-muted-foreground mt-1 italic">
                    "{response.response.text}"
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
