import React from "react";
import type { OpenEndedSubmission } from "../../../../../types/openEnded";
import { EmptyState } from "./EmptyState";

interface OpenEndedSubmissionsProps {
  submissions: OpenEndedSubmission[];
  maxLength: number;
}

export const OpenEndedSubmissions: React.FC<OpenEndedSubmissionsProps> = ({
  submissions,
  maxLength,
}) => {
  if (submissions.length === 0) {
    return <EmptyState maxLength={maxLength} />;
  }

  return (
    <div className="w-full">
      <div
        className="
          grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4
          gap-2 sm:gap-4
          max-h-[40vh] sm:max-h-none
          overflow-y-auto
          pr-1
        "
      >
        {submissions.map((submission, index) => (
          <div
            key={submission.id}
            className={`
              bg-neutral-100
              border border-neutral-300
              rounded-lg
              p-2 sm:p-4
              hover:shadow-md hover:border-primary/30
              transition-all duration-300 ease-out
              overflow-hidden
              opacity-0
              animate-[fadeIn_0.5s_ease-out_forwards]
            `}
            style={{
              animationDelay: `${index * 0.1}s`,
              animationFillMode: "forwards",
            }}
          >
            <div className="relative">
              <p className="text-gray-800 text-xs sm:text-sm leading-relaxed break-words">
                {submission.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};