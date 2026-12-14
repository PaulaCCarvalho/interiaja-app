import { useSessionMutations } from "../../hooks/useSessionQueries";
import type { Session } from "../../services/sessionService";

export const useSessionQueries = (): {
  startSessionMutation: (presentationId: string) => Promise<Session>;
  endSessionMutation: (
    sessionId: string,
  ) => Promise<{ success: boolean; message?: string }>;
  changeSlideMutation: (params: {
    sessionId: string;
    slideId: string;
  }) => Promise<Session>;
  isStarting: boolean;
  isEnding: boolean;
  isChangingSlide: boolean;
} => {
  const mutations = useSessionMutations();

  return {
    startSessionMutation: async (presentationId: string) => {
      const session: Session = await mutations.startSession(presentationId);
      return {
        ...session,
        presentationId,
      };
    },
    endSessionMutation: async (sessionId: string) => {
      const result = await mutations.endSession(sessionId);
      return {
        success: true,
        ...(typeof result === "object" && result !== null ? result : {}),
      };
    },
    changeSlideMutation: async ({ sessionId, slideId }) => {
      const session: Session = await mutations.changeSlide({
        sessionId,
        slideId,
      });
      return {
        ...session,
        presentationId: session.presentation?.id || "",
      };
    },
    isStarting: mutations.isStarting,
    isEnding: mutations.isEnding,
    isChangingSlide: mutations.isChangingSlide,
  };
};
