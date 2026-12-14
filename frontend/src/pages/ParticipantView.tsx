import React from "react";
import { ParticipantInterface } from "../components/app/participant/ParticipantInterface";
import { PresentationProvider } from "../contexts/presentation";

export const ParticipantView: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <PresentationProvider>
        <ParticipantInterface />
      </PresentationProvider>
    </div>
  );
};
