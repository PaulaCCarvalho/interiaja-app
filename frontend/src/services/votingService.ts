import { api } from "../lib/axiosConfig";

export const votingService = {
  async submitVote(
    slideId: string,
    optionIds: string[],
    sessionCode: string,
    participantName: string
  ) {
    const response = await api.post(
      `/participant/slides/${slideId}/vote`,
      { optionIds },
      {
        headers: {
          "x-session-code": sessionCode,
          "x-participant-name": participantName,
        },
      }
    );
    return response.data;
  },

  async submitOpenEnded(
    slideId: string,
    text: string,
    sessionCode: string,
    participantName: string
  ) {
    const response = await api.post(
      `/participant/slides/${slideId}/submit`,
      { text },
      {
        headers: {
          "x-session-code": sessionCode,
          "x-participant-name": participantName,
        },
      }
    );
    return response.data;
  },

  async submitScaleResponse(
    slideId: string,
    optionId: string,
    value: number,
    sessionCode: string,
    participantName: string
  ) {
    const response = await api.post(
      `/participant/slides/${slideId}/scale`,
      { optionId, value },
      {
        headers: {
          "x-session-code": sessionCode,
          "x-participant-name": participantName,
        },
      }
    );
    return response.data;
  },

  async submitRankingVote(
    slideId: string,
    rankings: { itemId: string; position: number }[],
    sessionCode: string,
    participantName: string
  ) {
    const response = await api.post(
      `/participant/slides/${slideId}/ranking`,
      { rankings },
      {
        headers: {
          "x-session-code": sessionCode,
          "x-participant-name": participantName,
        },
      }
    );
    return response.data;
  },

  async getResults(slideId: string) {
    const response = await api.get(`/participant/slides/${slideId}/results`);
    return response.data;
  },
};
