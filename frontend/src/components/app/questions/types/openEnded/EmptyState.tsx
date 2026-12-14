import React from "react";

interface EmptyStateProps {
  maxLength: number;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ maxLength }) => {
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-6 text-center">
          <h3 className="font-medium text-gray-700 mb-1 sm:mb-2 text-xs sm:text-base">
            Todas as respostas à sua pergunta serão mostradas aqui
          </h3>
          <p className="text-gray-500 text-[10px] sm:text-sm leading-relaxed">
            As respostas dos participantes aparecerão nesta área em tempo real.
          </p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-6 text-center">
          <h3 className="font-medium text-gray-700 mb-1 sm:mb-2 text-xs sm:text-base">
            Cada resposta pode ter até {maxLength} caracteres
          </h3>
          <p className="text-gray-500 text-[10px] sm:text-sm leading-relaxed">
            As respostas são limitadas a {maxLength} caracteres para manter a
            objetividade.
          </p>
        </div>
      </div>
    </div>
  );
};