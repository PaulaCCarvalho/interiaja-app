/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { presentationService } from "../services/presentationService";
import type { UpdatePresentationData } from "../types/presentation";

export const presentationKeys = {
  all: ["presentations"] as const,
  lists: () => [...presentationKeys.all, "list"] as const,
  details: () => [...presentationKeys.all, "detail"] as const,
  detail: (id: string) => [...presentationKeys.details(), id] as const,
};

export const usePresentations = () => {
  return useQuery({
    queryKey: presentationKeys.lists(),
    queryFn: presentationService.getPresentations,
  });
};

export const usePresentation = (id: string) => {
  return useQuery({
    queryKey: presentationKeys.detail(id),
    queryFn: () => presentationService.getPresentation(id),
    enabled: !!id,
  });
};

export const usePresentationData = (presentationId: string | undefined) => {
  const queryClient = useQueryClient();

  const {
    data: presentation,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: presentationKeys.detail(presentationId || ""),
    queryFn: async () => {
      if (!presentationId) {
        throw new Error("Presentation ID is required");
      }
      return presentationService.getPresentation(presentationId);
    },
    enabled: !!presentationId,
    staleTime: 60 * 1000,
    // Manter refetch automático apenas em background
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const updatePresentationMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdatePresentationData;
    }) => {
      return presentationService.updatePresentation(id, data);
    },
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({
        queryKey: presentationKeys.detail(id),
      });

      const previousPresentation = queryClient.getQueryData(
        presentationKeys.detail(id)
      );

      // Atualizar o cache otimisticamente
      queryClient.setQueryData(presentationKeys.detail(id), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          ...data,
          updatedAt: new Date().toISOString(),
        };
      });

      return { previousPresentation };
    },
    onSuccess: (updatedPresentation) => {
      queryClient.setQueryData(
        presentationKeys.detail(updatedPresentation.id),
        updatedPresentation
      );
      queryClient.invalidateQueries({ queryKey: presentationKeys.lists() });
    },
    onError: (_, variables, context) => {
      if (context?.previousPresentation) {
        queryClient.setQueryData(
          presentationKeys.detail(variables.id),
          context.previousPresentation
        );
      }
    },
  });

  const updatePresentation = async (data: UpdatePresentationData) => {
    if (!presentationId) {
      throw new Error("Presentation ID is required");
    }
    return updatePresentationMutation.mutateAsync({ id: presentationId, data });
  };

  return {
    presentation,
    isLoading,
    error,
    refetch,
    updatePresentation,
    isUpdating: updatePresentationMutation.isPending,
  };
};

export const useCreatePresentation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: presentationService.createPresentation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: presentationKeys.lists() });
    },
  });
};

export const useUpdatePresentation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePresentationData }) =>
      presentationService.updatePresentation(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({
        queryKey: presentationKeys.detail(id),
      });

      const previousPresentation = queryClient.getQueryData(
        presentationKeys.detail(id)
      );

      queryClient.setQueryData(presentationKeys.detail(id), (old: any) => ({
        ...old,
        ...data,
        updatedAt: new Date().toISOString(),
      }));

      return { previousPresentation };
    },
    onSuccess: (updatedPresentation) => {
      queryClient.setQueryData(
        presentationKeys.detail(updatedPresentation.id),
        updatedPresentation
      );
      queryClient.invalidateQueries({ queryKey: presentationKeys.lists() });
    },
    onError: (_, variables, context) => {
      if (context?.previousPresentation) {
        queryClient.setQueryData(
          presentationKeys.detail(variables.id),
          context.previousPresentation
        );
      }
    },
  });
};

export const useDeletePresentation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: presentationService.deletePresentation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: presentationKeys.lists() });
    },
  });
};