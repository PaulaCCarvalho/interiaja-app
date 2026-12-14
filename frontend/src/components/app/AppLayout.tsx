import { PresentationProvider } from "../../contexts/presentation";
import { Menu } from "./layout/Menu";
import { useLocation } from "react-router-dom";

interface AppLayoutProps {
  children: React.ReactNode;
  presentationId?: string;
  title?: string;
  actions?: React.ReactNode;
}

export const AppLayout = ({
  children,
  presentationId,
  title,
  actions,
}: AppLayoutProps) => {
  const location = useLocation();
  const isSessionPage = location.pathname.includes("/session");

  const layoutContent = (
    <>
      {!isSessionPage && <Menu />}
      <main
        className={
          isSessionPage
            ? "h-screen"
            : "flex-1 min-h-0 flex flex-col bg-gray-50"
        }
      >
        {title && !isSessionPage && (
          <div className="m-4 sm:m-6 sm:px-0 shrink-0">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0">
              <h1 className="text-lg sm:text-xl font-bold text-gray-800 min-w-0 truncate">
                {title}
              </h1>
              {actions ? (
                <div className="flex items-center w-full sm:w-auto">
                  {actions}
                </div>
              ) : null}
            </div>
          </div>
        )}
        <div
          className={
            isSessionPage ? "h-full" : "flex-1 min-h-0 flex flex-col"
          }
        >
          {children}
        </div>
      </main>
    </>
  );

  return (
    <div
      className={
        isSessionPage ? "h-screen" : "min-h-screen bg-gray-50 flex flex-col"
      }
    >
      {presentationId ? (
        <PresentationProvider presentationId={presentationId}>
          {layoutContent}
        </PresentationProvider>
      ) : (
        layoutContent
      )}
    </div>
  );
};