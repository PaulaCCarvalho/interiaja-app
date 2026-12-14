/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sessionService } from "../services/sessionService";
import { useMemo } from "react";
import type { SlideChangedData } from "../services/websocketService";

export const sessionKeys = {
  all: ["sessions"] as const,
  lists: () => [...sessionKeys.all, "list"] as const,
  list: (filters: string) => [...sessionKeys.lists(), { filters }] as const,
  details: () => [...sessionKeys.all, "detail"] as const,
  detail: (id: string) => [...sessionKeys.details(), id] as const,
  current: () => [...sessionKeys.all, "current"] as const,
  byCode: (code: string) => [...sessionKeys.all, "code", code] as const,
  participants: (sessionId: string) =>
    [...sessionKeys.detail(sessionId), "participants"] as const,
};

export const useSessionByCode = (code: string | undefined) => {
  return useQuery({
    queryKey: code ? sessionKeys.byCode(code) : ["session"],
    queryFn: () => {
      if (!code) throw new Error("Código da sessão é obrigatório");
      return sessionService.getSessionByCode(code);
    },
    enabled: !!code,
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });
};

export const useSlideData = (slideId: string | undefined) => {
  return useQuery({
    queryKey: ["slide", slideId],
    queryFn: async () => {
      if (!slideId) throw new Error("Slide ID é obrigatório");

      const response = await fetch(
        `${import.meta.env.VITE_API_URL_BASE}/slides/${slideId}`,
      );
      if (!response.ok) {
        throw new Error("Erro ao buscar slide");
      }
      return response.json();
    },
    enabled: !!slideId,
    retry: 1,
  });
};

export const useJoinSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      code,
      data,
    }: {
      code: string;
      data: {
        name: string;
        isAnonymous: boolean;
        browserToken: string;
        connectionId: string;
      };
    }) => sessionService.joinSession(code, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sessionKeys.byCode(variables.code),
      });
    },
  });
};

export const useRemoveParticipant = () => {
  return useMutation({
    mutationFn: async ({
      sessionId,
      participantId,
    }: {
      sessionId: string;
      participantId: string;
    }) => {
      const response = await fetch(
        `${
          import.meta.env.VITE_API_URL_BASE
        }/sessions/${sessionId}/participants/${participantId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Erro ao remover participante");
      }

      return response.json();
    },
  });
};

export const useSessionMutations = () => {
  const queryClient = useQueryClient();

  const startSessionMutation = useMutation({
    mutationFn: (presentationId: string) =>
      sessionService.createSession(presentationId),
    onSuccess: (newSession) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.current() });

      if (newSession && newSession.id) {
        queryClient.invalidateQueries({
          queryKey: sessionKeys.detail(newSession.id),
        });
        queryClient.setQueryData(sessionKeys.detail(newSession.id), newSession);
      }
    },
  });

  const endSessionMutation = useMutation({
    mutationFn: (sessionId: string) => sessionService.endSession(sessionId),
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.current() });
      queryClient.invalidateQueries({
        queryKey: sessionKeys.detail(sessionId),
      });
      queryClient.removeQueries({ queryKey: sessionKeys.detail(sessionId) });
    },
  });

  const changeSlideMutation = useMutation({
    mutationFn: ({
      sessionId,
      slideId,
    }: {
      sessionId: string;
      slideId: string;
    }) => sessionService.updateCurrentSlide(sessionId, slideId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: sessionKeys.detail(variables.sessionId),
      });
    },
  });

  const getSessionByCodeMutation = useMutation({
    mutationFn: (code: string) => sessionService.getSessionByCode(code),
    onSuccess: (session) => {
      if (session && session.id) {
        queryClient.setQueryData(sessionKeys.detail(session.id), session);
      }
    },
  });

  return {
    startSession: startSessionMutation.mutateAsync,
    endSession: endSessionMutation.mutateAsync,
    changeSlide: changeSlideMutation.mutateAsync,
    getSessionByCode: getSessionByCodeMutation.mutateAsync,
    isStarting: startSessionMutation.isPending,
    isEnding: endSessionMutation.isPending,
    isChangingSlide: changeSlideMutation.isPending,
  };
};

export const useParticipantSession = (pinCode: string | undefined) => {
  const {
    data: session,
    isLoading: isLoadingSession,
    error: sessionError,
    refetch: refetchSession,
  } = useSessionByCode(pinCode);

  const joinSessionMutation = useJoinSession();
  const removeParticipantMutation = useRemoveParticipant();

  return {
    session,
    isLoadingSession,
    sessionError,
    refetchSession,

    joinSession: joinSessionMutation.mutateAsync,
    isJoining: joinSessionMutation.isPending,
    removeParticipant: removeParticipantMutation.mutateAsync,
    isRemovingParticipant: removeParticipantMutation.isPending,

    isSessionActive: session?.isActive ?? false,
    presentationTitle:
      session?.presentation?.title || "Apresentação Interativa",
    participantCount: session?.participants?.length || 0,
  };
};

export const useCurrentSlide = (slideId: string | undefined, session: any) => {
  const currentSlide = useMemo(() => {
    if (!slideId || !session?.presentation?.slides) return null;

    return session.presentation.slides.find(
      (slide: SlideChangedData) => slide.id === slideId,
    );
  }, [slideId, session]);

  return {
    currentSlide,
    isLoadingSlide: false,
    slideError: null,
  };
};
