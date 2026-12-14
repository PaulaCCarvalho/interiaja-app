import { Button } from "../components/ui/button";
import { Search } from "lucide-react";
import { Input } from "../components/ui/input";
import { useState } from "react";
import { PresentationCard } from "../components/cards/PresentationCard";
import { NewPresentationCard } from "../components/cards/NewPresentationCard";
import { AppLayout } from "../components/app/AppLayout";
import { usePresentations } from "../hooks/usePresentations";
import { LoadingState } from "../components/loading/LoadingState";

export const Dashboard = () => {
  const { data: presentations, isLoading, error } = usePresentations();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredPresentations = presentations?.filter((presentation) =>
    presentation.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (isLoading) {
    return (
      <AppLayout title="Minhas Apresentações">
        <div className="min-h-[60vh] sm:min-h-[400px] flex items-center justify-center px-4">
          <LoadingState
            variant="light"
            message="Carregando suas apresentações..."
          />
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout title="Minhas Apresentações">
        <div className="flex items-center justify-center min-h-[60vh] sm:min-h-[400px] mx-4 sm:mx-6">
          <div className="text-center">
            <div className="text-red-600 text-base sm:text-lg mb-2">
              Erro ao carregar apresentações
            </div>
            <div className="text-gray-600 text-xs sm:text-sm mb-4 break-words">
              {error instanceof Error ? error.message : "Erro desconhecido"}
            </div>
            <Button onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={`Suas apresentações ${
        filteredPresentations ? `(${filteredPresentations.length})` : ""
      }`}
      actions={
        <div className="flex items-center w-full sm:w-auto mx-0 sm:mx-6">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <Input
              placeholder="Buscar apresentações..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 w-full sm:w-64 bg-white h-9 sm:h-8 text-sm"
            />
          </div>
        </div>
      }
    >
      <div className="space-y-4 mx-4 sm:mx-6">
        <div>
          {filteredPresentations && filteredPresentations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
              <NewPresentationCard
                existingPresentations={presentations || []}
              />
              {filteredPresentations.map((presentation) => (
                <PresentationCard
                  key={presentation.id}
                  presentation={presentation}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-4 sm:py-8">
              {searchTerm ? (
                <div className="space-y-2 px-4">
                  <div className="text-gray-500 text-sm break-words">
                    Nenhuma apresentação encontrada para "{searchTerm}"
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setSearchTerm("")}
                    size="sm"
                  >
                    Limpar busca
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 max-w-md mx-auto px-4">
                  <div className="space-y-1">
                    <div className="text-gray-500 text-sm">
                      Você ainda não tem apresentações
                    </div>
                    <div className="text-gray-400 text-xs">
                      Crie sua primeira apresentação para começar
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <NewPresentationCard existingPresentations={[]} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};