import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Button } from "../../ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import { Separator } from "../../ui/separator";
import { LogOut, LayoutDashboard, ChartColumnBig } from "lucide-react";
import { EditorHeader } from "./EditorHeader";
import { MenuLogo } from "../../logo/Logo";

interface MenuProps {
  editorHeader?: React.ReactNode;
}

const Menu = ({ editorHeader }: MenuProps) => {
  const { user, logout, isLoggingOut } = useAuth();
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isEditorPage = location.pathname.includes("/presentation/edit/");
  const isDashboardPage = location.pathname === "/dashboard";
  const isSessionPage = location.pathname.includes("/session");
  const isParticipantPage = location.pathname.includes("/pin/");

  const showDashboardButton = !isDashboardPage && user;

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleSettingsClick = () => {
    navigate("/presentations/reports");
    setIsPopoverOpen(false);
  };

  const handleDashboardClick = () => {
    navigate("/dashboard");
    setIsPopoverOpen(false);
  };

  const getPageTitle = () => {
    if (isEditorPage) return "Editor";
    if (isSessionPage) return "Sessão";
    if (isParticipantPage) return "Participante";
    return "";
  };

  const editorHeaderNode = editorHeader || <EditorHeader />;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white/80 backdrop-blur-md shadow-sm">
      <div className="container mx-auto flex h-14 sm:h-16 items-center justify-between gap-2 px-2 sm:px-4">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <MenuLogo size="sm" />

          {showDashboardButton && (
            <>
              <Button
                variant="ghost"
                onClick={handleDashboardClick}
                className="hidden sm:flex items-center gap-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100"
                size="sm"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="text-sm font-medium">Dashboard</span>
              </Button>
              <div className="hidden sm:block h-6 w-px bg-neutral-300" />
            </>
          )}

          <Button
            variant="ghost"
            onClick={handleSettingsClick}
            className="hidden sm:flex items-center gap-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100"
            size="sm"
          >
            <ChartColumnBig className="h-4 w-4" />
            <span className="text-sm font-medium">Relatórios</span>
          </Button>

          {getPageTitle() && !isEditorPage && (
            <>
              <div className="hidden sm:block h-6 w-px bg-neutral-300" />
              <span className="hidden sm:inline text-sm font-medium text-neutral-400 truncate">
                {getPageTitle()}
              </span>
            </>
          )}
        </div>

        {isEditorPage && (
          <div className="hidden lg:flex flex-1 mx-6 min-w-0">
            {editorHeaderNode}
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {user && (
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full p-0 hover:bg-neutral-100"
                >
                  <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border border-neutral-300 hover:border-neutral-400 transition-colors">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="bg-gradient-to-br from-amber-100 to-pink-100 text-amber-700 font-semibold text-xs sm:text-sm">
                      {getUserInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-64 p-2" align="end">
                <div className="space-y-2">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-semibold text-neutral-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">
                      {user.email}
                    </p>
                  </div>

                  <Separator className="bg-neutral-200" />

                  <div className="flex flex-col gap-0.5 sm:hidden">
                    {showDashboardButton && (
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-sm font-normal text-neutral-700 hover:bg-neutral-100"
                        onClick={handleDashboardClick}
                      >
                        <LayoutDashboard className="h-4 w-4 mr-2" />
                        Dashboard
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-sm font-normal text-neutral-700 hover:bg-neutral-100"
                      onClick={handleSettingsClick}
                    >
                      <ChartColumnBig className="h-4 w-4 mr-2" />
                      Relatórios
                    </Button>
                    <Separator className="bg-neutral-200 my-1" />
                  </div>

                  <Button
                    variant="ghost"
                    className="w-full justify-start text-sm font-normal text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                  >
                    {isLoggingOut ? (
                      <div className="flex items-center space-x-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                        <span>Saindo...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <LogOut className="h-4 w-4" />
                        <span>Sair</span>
                      </div>
                    )}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {isEditorPage && (
        <div className="lg:hidden border-t border-neutral-200 px-2 sm:px-4 py-1.5 bg-white/60">
          {editorHeaderNode}
        </div>
      )}
    </header>
  );
};

export { Menu };