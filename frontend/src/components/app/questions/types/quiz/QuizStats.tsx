import React from "react";
import { CheckCircle, Clock, AlertCircle } from "lucide-react";

interface QuizStatsProps {
  totalQuestions: number;
  answeredQuestions: number;
  pendingQuestions: number;
}

export const QuizStats: React.FC<QuizStatsProps> = ({
  totalQuestions,
  answeredQuestions,
  pendingQuestions,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between bg-linear-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
      <div className="flex items-center gap-6 mb-4 md:mb-0">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            <div className="text-xl font-semibold text-amber-600">
              {pendingQuestions}
            </div>
          </div>
          <div className="text-xs text-gray-500">A responder</div>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <div className="text-xl font-semibold text-green-600">
              {answeredQuestions}
            </div>
          </div>
          <div className="text-xs text-gray-500">Respondidas</div>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Clock className="w-5 h-5 text-purple-500" />
            <div className="text-lg font-semibold text-purple-600">
              {totalQuestions}
            </div>
          </div>
          <div className="text-xs text-gray-500">Total recebidas</div>
        </div>
      </div>

      <div className="text-sm text-gray-600 bg-white px-4 py-2 rounded-lg border">
        <div className="flex items-center gap-2">
          <span className="font-medium">Atalhos:</span>
          <kbd className="px-2 py-1 bg-gray-100 rounded border text-xs">
            Espaço
          </kbd>
          <span className="text-gray-400">ou</span>
          <kbd className="px-2 py-1 bg-gray-100 rounded border text-xs">
            Enter
          </kbd>
          <span className="text-gray-500">= Responder e próxima</span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <kbd className="px-2 py-1 bg-gray-100 rounded border text-xs">←</kbd>
          <kbd className="px-2 py-1 bg-gray-100 rounded border text-xs">→</kbd>
          <span className="text-gray-500">= Navegar entre perguntas</span>
        </div>
      </div>
    </div>
  );
};