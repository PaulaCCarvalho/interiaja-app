export type TextAlign = "left" | "center" | "right";
export type FontWeight = "normal" | "bold";

/**
 * Interface para formatação de texto
 */
export interface TextFormatting {
  fontSize: number;
  fontFamily: string;
  fontWeight: "normal" | "bold";
  textAlign: "left" | "center" | "right";
  color: string;
  backgroundColor: string;
}

/**
 * Configurações padrão para formatação de texto
 */
export const DEFAULT_TEXT_FORMATTING: TextFormatting = {
  fontSize: 24,
  fontFamily: "Inter, sans-serif",
  fontWeight: "normal",
  textAlign: "center",
  color: "#000000",
  backgroundColor: "transparent",
};

/**
 * Opções de cores para texto
 */
export const COLOR_OPTIONS = [
  "#000000",
  "#ffffff",
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#6b7280",
  "#84cc16",
  "#fb2c36",
  "#00bc7d",
  "#00b8db",
  "#ad46ff",
  "#ff2056",
];

export const COLORS_GRAPHICS = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#6366f1",
  "#14b8a6",
  "#f97316",
  "#6b7280",
  "#84cc16",
  "#06b6d4",
  "#d946ef",
  "#f43f5e",
  "#0ea5e9",
];

/**
 * Opções de cores para fundo
 */
export const BACKGROUND_OPTIONS = [
  "transparent",
  "#ffffff",
  "#f3f4f6",
  "#fef2f2",
  "#fff7ed",
  "#fefce8",
  "#f0fdf4",
  "#ecfeff",
  "#eff6ff",
  "#f5f3ff",
];

export const CHART_COLORS = [
  "#3b82f6", // Azul
  "#ef4444", // Vermelho
  "#22c55e", // Verde
  "#f97316", // Laranja
  "#8b5cf6", // Violeta
  "#06b6d4", // Ciano
  "#eab308", // Amarelo
  "#ec4899", // Rosa
  "#10b981", // Esmeralda
  "#6366f1", // Índigo
  "#f43f5e", // Rosa Forte
  "#84cc16", // Lima
  "#0ea5e9", // Azul Céu
  "#d946ef", // Fúcsia
  "#f59e0b", // Âmbar
  "#14b8a6", // Teal
  "#7c3aed", // Roxo Escuro
  "#db2777", // Rosa Escuro
  "#4d7c0f", // Verde Oliva
  "#0369a1", // Ciano Escuro
  "#b91c1c", // Vermelho Escuro
  "#be123c", // Carmesim
  "#65a30d", // Verde Limão
  "#c026d3", // Magenta
  "#ea580c", // Laranja Escuro
  "#4338ca", // Índigo Escuro
  "#0891b2", // Ciano Médio
  "#d97706", // Âmbar Escuro
  "#6b7280", // Cinza
  "#047857", // Esmeralda Escuro
];