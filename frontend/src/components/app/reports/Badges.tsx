import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { SlideKind } from "../../../types/slides";
import type { LucideIcon } from "lucide-react";
import {
  HelpCircle,
  BarChart3,
  ListChecks,
  Award,
  Brain,
  TrendingUp,
  MessageSquare,
} from "lucide-react";
import type { SessionStatus } from "../../../types/session";

const sessionStatusVariants: Record<
  SessionStatus,
  { label: string; className: string }
> = {
  ACTIVE: { label: "Ativa", className: "bg-green-100 text-green-700" },
  ARCHIVED: { label: "Arquivada", className: "bg-gray-100 text-gray-700" },
  EXPIRED: { label: "Expirada", className: "bg-yellow-100 text-yellow-700" },
  CLOSED: { label: "Encerrada", className: "bg-blue-100 text-blue-700" },
};

const slideTypeVariants: Record<
  SlideKind,
  { label: string; className: string; icon: LucideIcon }
> = {
  MULTIPLE_CHOICE: {
    label: "Múltipla Escolha",
    className: "bg-blue-100 text-blue-700",
    icon: ListChecks,
  },
  WORD_CLOUD: {
    label: "Nuvem de Palavras",
    className: "bg-purple-100 text-purple-700",
    icon: BarChart3,
  },
  SCALE: {
    label: "Escala",
    className: "bg-green-100 text-green-700",
    icon: TrendingUp,
  },
  OPEN_ENDED: {
    label: "Resposta Aberta",
    className: "bg-orange-100 text-orange-700",
    icon: MessageSquare,
  },
  RANKING: {
    label: "Ranking",
    className: "bg-pink-100 text-pink-700",
    icon: Award,
  },
  QUIZ: {
    label: "Quiz",
    className: "bg-yellow-100 text-yellow-700",
    icon: HelpCircle,
  },
  FLASHCARD: {
    label: "Flashcard",
    className: "bg-indigo-100 text-indigo-700",
    icon: Brain,
  },
};

interface SessionStatusBadgeProps {
  status: SessionStatus;
}

export function SessionStatusBadge({ status }: SessionStatusBadgeProps) {
  const variant = sessionStatusVariants[status] || {
    label: status,
    className: "bg-gray-100 text-gray-700",
  };

  return (
    <Badge
      className={cn(variant.className, "hover:bg-opacity-80")}
      variant="outline"
    >
      {variant.label}
    </Badge>
  );
}

interface SlideTypeBadgeProps {
  type: SlideKind;
}

export function SlideTypeBadge({ type }: SlideTypeBadgeProps) {
  const variant = slideTypeVariants[type] || {
    label: type,
    className: "bg-gray-100 text-gray-700",
    icon: HelpCircle,
  };
  const Icon = variant.icon;

  return (
    <Badge
      className={cn(
        variant.className,
        "hover:bg-opacity-80 flex items-center gap-1",
      )}
      variant="outline"
    >
      <Icon className="h-3 w-3" />
      {variant.label}
    </Badge>
  );
}
