import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";

import { useAuth } from "../hooks/useAuth";
import { api } from "../lib/axiosConfig";
import type { Presentation } from "../types/presentation";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import type {
  AggregatedStats,
  SessionWithMetadata,
  ViewMode,
} from "../types/reports";
import { ReportsHeader } from "../components/app/reports/ReportsHeader";
import { StatsCards } from "../components/app/reports/StatsCards";
import { MetricCards } from "../components/app/reports/MetricCards";
import {
  FileText,
  LayoutDashboard,
  PieChart,
  Calendar,
  Sparkles,
} from "lucide-react";
import { OverviewTab } from "../components/app/reports/overviewTab/OverviewTab";
import { PresentationsTab } from "../components/app/reports/presentationsTab/PresentationsTab";
import { SessionsTab } from "../components/app/reports/sessionsTab/SessionsTab";
import { SlidesTab } from "../components/app/reports/slidesTab/SlidesTab";
import { PresentationDetailsModal } from "../components/app/reports/modals/PresentationDetailsModal";
import { SessionDetailsModal } from "../components/app/reports/modals/SessionDetailsModal";
import { ReportsSkeleton } from "../components/app/reports/ReportsSkeleton";
import { AppLayout } from "../components/app/AppLayout";
import { ThemeAnalysesTab } from "../components/app/reports/themeAnalysis/ThemeAnalysesTab";
import { cn } from "../lib/utils";
import { Badge } from "@/components/ui/badge";
import { OpenEndedAnalysesTab } from "@/components/app/reports/openEndedAnalysis/OpenEndedAnalysesTab";

const tabConfig = [
  {
    id: "overview",
    label: "Visão Geral",
    icon: PieChart,
    description: "Dashboard",
    color: "from-blue-500 to-cyan-500",
    bgLight: "from-blue-50 to-cyan-50",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    id: "presentations",
    label: "Apresentações",
    icon: FileText,
    description: "Navegue por apresentações",
    color: "from-purple-500 to-pink-500",
    bgLight: "from-purple-50 to-pink-50",
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
  },
  {
    id: "sessions",
    label: "Sessões",
    icon: Calendar,
    description: "Histórico de sessões",
    color: "from-emerald-500 to-teal-500",
    bgLight: "from-emerald-50 to-teal-50",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
  },
  {
    id: "slides",
    label: "Slides",
    icon: LayoutDashboard,
    description: "Desempenho por slide",
    color: "from-amber-500 to-orange-500",
    bgLight: "from-amber-50 to-orange-50",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
  },
  {
    id: "theme-analyses",
    label: "Análises Temática",
    icon: Sparkles,
    description: "Das nuvens de palavras",
    color: "from-rose-500 to-red-500",
    bgLight: "from-rose-50 to-red-50",
    iconBg: "bg-rose-100",
    iconColor: "text-rose-600",
  },
  {
    id: "open-ended-analyses",
    label: "Análises de respostas",
    icon: Sparkles,
    description: "Das perguntas abertas",
    color: "from-indigo-500 to-violet-500",
    bgLight: "from-indigo-50 to-violet-50",
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
  },
] as const;

export default function ReportsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presentationIdFromUrl = searchParams.get("presentationId");

  const [viewMode, setViewMode] = useState<ViewMode>("overview");
  const [selectedPresentation, setSelectedPresentation] =
    useState<Presentation | null>(null);
  const [selectedSession, setSelectedSession] =
    useState<SessionWithMetadata | null>(null);
  const [showPresentationModal, setShowPresentationModal] = useState(false);

  const { isLoading: isAuthLoading } = useAuth();

  const { data: presentations, isLoading: isLoadingPresentations } = useQuery({
    queryKey: ["presentations", user?.id],
    queryFn: async () => {
      const response = await api.get("/presentations");
      return response.data as Presentation[];
    },
    enabled: !!user,
  });

  const { data: sessions, isLoading: isLoadingSessions } = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("sortBy", "date");
      params.append("sortOrder", "desc");
      const response = await api.get(`/reports/sessions?${params.toString()}`);
      return response.data as SessionWithMetadata[];
    },
    enabled: !!user,
  });

  const { data: aggregatedStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["reports", "aggregated"],
    queryFn: async () => {
      const response = await api.get(`/reports/aggregated-stats`);
      return response.data as AggregatedStats;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (presentationIdFromUrl && presentations?.length) {
      const presentation = presentations.find(
        (p) => p.id === presentationIdFromUrl,
      );
      if (presentation) {
        setSelectedPresentation(presentation);
        setShowPresentationModal(true);
        setViewMode("presentations");
      }
    }
  }, [presentationIdFromUrl, presentations]);

  const handleSelectPresentation = (presentation: Presentation) => {
    setSelectedPresentation(presentation);
    setShowPresentationModal(true);
  };

  const handleSelectSession = (session: SessionWithMetadata) => {
    setSelectedSession(session);
  };

  const handleNavigateToDashboard = () => {
    navigate("/dashboard");
  };

  const getTabCount = (tabId: string) => {
    switch (tabId) {
      case "presentations":
        return presentations?.length || 0;
      case "sessions":
        return sessions?.length || 0;
      case "slides":
        return aggregatedStats?.topSlides?.length || 0;
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
          <ReportsHeader onNavigateToDashboard={handleNavigateToDashboard} />

          {isLoadingPresentations ||
          isLoadingSessions ||
          isLoadingStats ||
          isAuthLoading ? (
            <ReportsSkeleton />
          ) : (
            <>
              <Tabs
                value={viewMode}
                onValueChange={(value) => setViewMode(value as ViewMode)}
                className="space-y-4 sm:space-y-6"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-100/50 via-indigo-100/50 to-amber-100/50 rounded-xl sm:rounded-2xl blur-xl -z-10" />

                  <div className="-mx-3 px-3 sm:mx-0 sm:px-0 overflow-x-auto sm:overflow-visible">
         
                    <TabsList
                      className="
                        relative
                        inline-flex w-max min-w-full
                        sm:flex sm:w-full sm:min-w-0
                        min-h-16 sm:min-h-24
                        flex-nowrap sm:flex-wrap
                        p-0
                        bg-white/90 backdrop-blur-sm
                        rounded-xl sm:rounded-2xl
                        shadow-lg border border-gray-200/80
                        justify-start sm:justify-center
                      "
                    >
                      {tabConfig.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = viewMode === tab.id;
                        const count = getTabCount(tab.id);

                        return (
                          <TabsTrigger
                            key={tab.id}
                            value={tab.id}
                            className={cn(
                              "relative shrink-0 sm:flex-1 sm:min-w-[140px] h-auto py-3 sm:py-6 px-2.5 sm:px-4 rounded-lg sm:rounded-xl transition-all duration-300 cursor-pointer",
                              "data-[state=active]:shadow-md",
                              "hover:bg-gray-50",
                              isActive &&
                                `bg-gradient-to-r ${tab.bgLight} border border-${tab.color.split("-")[1]}-200`,
                            )}
                          >
                            {isActive && (
                              <motion.div
                                layoutId="activeTabIndicator"
                                className={cn(
                                  "absolute -bottom-0.5 left-2 right-2 sm:left-4 sm:right-4 h-1 rounded-full",
                                  `bg-gradient-to-r ${tab.color}`,
                                )}
                                transition={{
                                  type: "spring",
                                  stiffness: 500,
                                  damping: 30,
                                }}
                              />
                            )}

                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-1 sm:gap-3 w-full">
                              <div
                                className={cn(
                                  "p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-all duration-300 shrink-0",
                                  isActive
                                    ? `bg-gradient-to-r ${tab.color} text-white shadow-md`
                                    : `${tab.iconBg} ${tab.iconColor}`,
                                )}
                              >
                                <Icon className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
                              </div>

                              <div className="flex-1 text-center sm:text-left min-w-0">
                                <div className="flex items-center justify-center sm:justify-start gap-1 sm:gap-2 flex-wrap">
                                  <span
                                    className={cn(
                                      "font-semibold text-[10px] sm:text-base leading-tight sm:leading-normal whitespace-nowrap sm:whitespace-normal",
                                      isActive
                                        ? "text-gray-900"
                                        : "text-gray-700",
                                    )}
                                  >
                                    {tab.label}
                                  </span>
                                  {count !== null && count > 0 && (
                                    <Badge
                                      variant="secondary"
                                      className={cn(
                                        "text-[9px] sm:text-xs font-bold px-1 sm:px-2 py-0 sm:py-0.5 h-4 sm:h-auto",
                                        isActive
                                          ? `bg-gradient-to-r ${tab.color} text-white border-0`
                                          : "bg-gray-200 text-gray-600",
                                      )}
                                    >
                                      {count}
                                    </Badge>
                                  )}
                                </div>
                                <p
                                  className={cn(
                                    "hidden sm:block text-xs mt-0.5",
                                    isActive
                                      ? "text-gray-600"
                                      : "text-gray-500",
                                  )}
                                >
                                  {tab.description}
                                </p>
                              </div>
                            </div>
                          </TabsTrigger>
                        );
                      })}
                    </TabsList>
                  </div>
                </div>

                <TabsContent
                  value="overview"
                  className="space-y-3 sm:space-y-6 mt-3 sm:mt-6"
                >
                  {aggregatedStats && <OverviewTab stats={aggregatedStats} />}
                </TabsContent>

                <TabsContent
                  value="presentations"
                  className="space-y-3 sm:space-y-6 mt-3 sm:mt-6"
                >
                  <PresentationsTab
                    presentations={presentations || []}
                    sessions={sessions || []}
                    aggregatedStats={aggregatedStats}
                    onSelectPresentation={handleSelectPresentation}
                  />
                </TabsContent>

                <TabsContent
                  value="sessions"
                  className="space-y-3 sm:space-y-6 mt-3 sm:mt-6"
                >
                  <SessionsTab
                    sessions={sessions || []}
                    presentations={presentations || []}
                    onSelectSession={handleSelectSession}
                  />
                </TabsContent>

                <TabsContent
                  value="slides"
                  className="space-y-3 sm:space-y-6 mt-3 sm:mt-6"
                >
                  {aggregatedStats && (
                    <SlidesTab slides={aggregatedStats.topSlides} />
                  )}
                </TabsContent>

                <TabsContent
                  value="theme-analyses"
                  className="space-y-3 sm:space-y-6 mt-3 sm:mt-6"
                >
                  <ThemeAnalysesTab />
                </TabsContent>

                <TabsContent
                  value="open-ended-analyses"
                  className="space-y-3 sm:space-y-6"
                >
                  <OpenEndedAnalysesTab />
                </TabsContent>
              </Tabs>

              {aggregatedStats && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="space-y-3 sm:space-y-6"
                >
                  <StatsCards stats={aggregatedStats} />
                  <MetricCards stats={aggregatedStats} />
                </motion.div>
              )}
            </>
          )}
        </div>

        <PresentationDetailsModal
          presentation={selectedPresentation}
          sessions={
            sessions?.filter(
              (s) => s.presentationId === selectedPresentation?.id,
            ) || []
          }
          open={showPresentationModal}
          onOpenChange={setShowPresentationModal}
        />

        <SessionDetailsModal
          session={selectedSession}
          onOpenChange={() => setSelectedSession(null)}
        />
      </div>
    </AppLayout>
  );
}