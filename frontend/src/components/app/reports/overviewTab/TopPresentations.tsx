import { cn } from "../../../../lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../ui/card";

interface TopPresentationsProps {
  presentations: Array<{
    id: string;
    title: string;
    sessions: number;
    participants: number;
    responses: number;
  }>;
  onSelectPresentation?: (id: string) => void;
}

export function TopPresentations({
  presentations,
  onSelectPresentation,
}: TopPresentationsProps) {
  return (
    <Card>
      <CardHeader className="p-3 sm:p-6">
        <CardTitle className="text-base sm:text-lg">Top Apresentações</CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Mais participantes
        </CardDescription>
      </CardHeader>
      <CardContent className="p-2 sm:p-6 pt-0 sm:pt-0">
        <div className="space-y-2 sm:space-y-4">
          {presentations.map((pres, index) => (
            <div
              key={pres.id}
              className="flex items-center justify-between gap-2 p-2 sm:p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
              onClick={() => onSelectPresentation?.(pres.id)}
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div
                  className={cn(
                    "w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full flex items-center justify-center font-medium text-xs sm:text-sm",
                    index === 0
                      ? "bg-yellow-100 text-yellow-700"
                      : index === 1
                        ? "bg-gray-100 text-gray-700"
                        : index === 2
                          ? "bg-orange-100 text-orange-700"
                          : "bg-blue-100 text-blue-700",
                  )}
                >
                  #{index + 1}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-xs sm:text-sm truncate">
                    {pres.title}
                  </p>
                  <p className="text-[10px] sm:text-sm text-muted-foreground truncate">
                    {pres.sessions} sessões
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-medium text-xs sm:text-sm">
                  {pres.participants}
                </p>
                <p className="text-[10px] sm:text-sm text-muted-foreground">
                  participantes
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}