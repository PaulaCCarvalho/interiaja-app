import { useState } from "react";
import { useCreatePresentation } from "../../hooks/usePresentations";
import { Plus } from "lucide-react";
import type { Presentation } from "../../types/presentation";
import { LoadingState } from "../loading/LoadingState";

interface NewPresentationCardProps {
  onCreated?: () => void;
  existingPresentations?: Presentation[];
}

export const NewPresentationCard = ({
  onCreated,
  existingPresentations = [],
}: NewPresentationCardProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const createMutation = useCreatePresentation();

  const generateDefaultTitle = () => {
    const presentationCount = existingPresentations.filter((pres) =>
      pres.title.startsWith("Apresentação "),
    ).length;

    const nextNumber = presentationCount + 1;

    return `Apresentação ${nextNumber}`;
  };

  const handleCreatePresentation = async () => {
    setIsCreating(true);

    try {
      const defaultTitle = generateDefaultTitle();

      await createMutation.mutateAsync({
        title: defaultTitle,
        settings: {},
      });

      onCreated?.();
    } catch (error) {
      console.error("Erro ao criar apresentação:", error);
    } finally {
      setIsCreating(false);
    }
  };

  if (isCreating || createMutation.isPending) {
    return (
      <div className="bg-white rounded-lg border-2 border-dashed border-amber-300 shadow-sm p-3 flex flex-col items-center justify-center aspect-[2/1]">
        <LoadingState
          variant="light"
          message="Criando uma nova apresentação..."
        />
      </div>
    );
  }

  return (
    <button
      onClick={handleCreatePresentation}
      disabled={createMutation.isPending}
      className="bg-white rounded-lg border-2 border-dashed border-gray-300 shadow-sm hover:border-amber-400 hover:bg-amber-50 transition-all duration-200 p-3 flex flex-col items-center justify-center text-gray-500 hover:text-amber-600 w-full group aspect-[2/1] disabled:opacity-50"
    >
      <div className="flex flex-col items-center space-y-1.5">
        <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
          <Plus className="h-4 w-4 text-amber-600" />
        </div>
        <div className="font-medium text-xs text-center">Nova apresentação</div>
      </div>
    </button>
  );
};
