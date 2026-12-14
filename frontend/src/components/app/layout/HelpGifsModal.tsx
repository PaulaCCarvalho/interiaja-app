import { useState, useMemo } from "react";
import { ScrollArea } from "../../ui/scroll-area";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "../../ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import {
    Layers,
    SquareStack,
    ChartNoAxesGantt,
    MessageCircle,
    ChartBarDecreasing,
    RulerDimensionLine,
    SwatchBook,
    MessagesSquare,
} from "lucide-react";
import { cn } from "../../../lib/utils";

const getGifUrl = (filename: string) => `/gifs/${filename}`;

const multipleChoiceBarsGif = getGifUrl("multipla-escolha-grafico-barras_v2.gif");
const multipleChoicePizzaGif = getGifUrl("multipla-escolha-grafico-pizza_v2.gif");
const multipleChoiceDotGif = getGifUrl("multipla-escolha-grafico-pontos_v2.gif");
const multipleChoiceDonutGif = getGifUrl("multipla-escolha-grafico-rosca_v2.gif");
const wordCloudGif = getGifUrl("nuvens-palavras_v2.gif");
const openEndedGif = getGifUrl("pergunta-aberta_v2.gif");
const rankingGif = getGifUrl("ranking_v2.gif");
const scaleGif = getGifUrl("escala_v2.gif");
const quizGif = getGifUrl("pergunta-resposta_v2.gif");
const flashcardsGif = getGifUrl("flashcards_v2.gif");

interface HelpGifsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const helpSections = [
    {
        id: "multiple-choice",
        title: "Múltipla Escolha",
        color: "purple",
        icon: <SquareStack className="h-12 w-12" />,
        gifs: [
            { src: multipleChoiceBarsGif, label: "Gráfico de Barras" },
            { src: multipleChoicePizzaGif, label: "Gráfico de Pizza" },
            { src: multipleChoiceDonutGif, label: "Gráfico de Rosca" },
            { src: multipleChoiceDotGif, label: "Gráfico de Pontos" },
        ],
        description:
            "Os participantes votam em uma ou mais opções pré-definidas. Os resultados são exibidos em gráficos de barras, pizza ou rosca.",
    },
    {
        id: "word-cloud",
        title: "Nuvem de Palavras",
        color: "purple",
        icon: <ChartNoAxesGantt className="h-12 w-12" />,
        gifs: [{ src: wordCloudGif, label: "Nuvem de Palavras" }],
        description:
            "Os participantes enviam palavras ou frases curtas. As mais enviadas aparecem maiores, formando uma nuvem visual de ideias.",
    },
    {
        id: "open-ended",
        title: "Pergunta Aberta",
        color: "purple",
        icon: <MessageCircle className="h-12 w-12" />,
        gifs: [{ src: openEndedGif, label: "Pergunta Aberta" }],
        description:
            "Permite que os participantes enviem respostas de texto livre. As respostas são exibidas em uma lista ou em balões.",
    },
    {
        id: "ranking",
        title: "Ranking",
        color: "purple",
        icon: <ChartBarDecreasing className="h-12 w-12" />,
        gifs: [{ src: rankingGif, label: "Ranking" }],
        description:
            "Os participantes ordenam uma lista de itens de acordo com sua preferência. O resultado mostra a ordem média de preferência.",
    },
    {
        id: "scale",
        title: "Escala",
        color: "purple",
        icon: <RulerDimensionLine className="h-12 w-12" />,
        gifs: [{ src: scaleGif, label: "Escala" }],
        description:
            "Os participantes avaliam itens em uma escala (ex: 1 a 5 estrelas). Ideal para medir níveis de satisfação ou concordância.",
    },
    {
        id: "quiz",
        title: "Pergunta e Resposta",
        color: "purple",
        icon: <MessagesSquare className="h-12 w-12" />,
        gifs: [{ src: quizGif, label: "Quiz" }],
        description:
            "Os participantes enviam perguntas para o apresentador, que pode gerenciá-las e respondê-las durante a apresentação.",
    },
    {
        id: "flashcards",
        title: "Flashcards",
        color: "purple",
        icon: <SwatchBook className="h-12 w-12" />,
        gifs: [{ src: flashcardsGif, label: "Flashcards" }],
        description:
            "Crie cartões de estudo com frente e verso. Ideal para memorização e revisão de conteúdo de forma interativa.",
    },
];

export const HelpGifsModal = ({ isOpen, onClose }: HelpGifsModalProps) => {
    const [activeTab, setActiveTab] = useState(helpSections[0].id);
    const [selectedGifIndex, setSelectedGifIndex] = useState<number>(0);

    const activeSection = useMemo(
        () => helpSections.find((s) => s.id === activeTab) || helpSections[0],
        [activeTab],
    );

    const handleTabChange = (value: string) => {
        setActiveTab(value);
        setSelectedGifIndex(0);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="min-w-[95vw] h-[90vh] flex flex-col p-0 bg-gray-50">
                <ScrollArea className="h-full">
                    <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 rounded-t-lg">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold text-white">
                                Como funcionam as Perguntas Interativas?
                            </DialogTitle>
                            <DialogDescription className="text-purple-100 mt-1 text-lg">
                                Veja uma demonstração de como cada tipo de pergunta aparece para os
                                participantes.
                            </DialogDescription>
                        </DialogHeader>
                    </div>

                    <Tabs
                        value={activeTab}
                        onValueChange={handleTabChange}
                        className="flex-1 flex flex-col justify-center items-center"
                    >
                        <TabsList className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 bg-transparent my-7 flex-shrink-0">
                            {helpSections.map((section) => {
                                const isSelected = activeTab === section.id;
                                return (
                                    <TabsTrigger
                                        key={section.id}
                                        value={section.id}
                                        className={cn(
                                            "flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all duration-300",
                                            isSelected
                                                ? `border-${section.color}-500 !bg-white shadow-lg`
                                                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 ",
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                "p-3 rounded-full",
                                                isSelected
                                                    ? `bg-${section.color}-100 text-${section.color}-600 `
                                                    : "bg-gray-100 text-gray-500 ",
                                            )}
                                        >
                                            {section.icon}
                                        </div>
                                        <span
                                            className={cn(
                                                "text-sm font-semibold text-center",
                                                isSelected ? `text-${section.color}-700` : "text-gray-700",
                                            )}
                                        >
                                            {section.title}
                                        </span>
                                    </TabsTrigger>
                                );
                            })}
                        </TabsList>

                        <TabsContent value={activeTab} className="flex justify-center items-center m-7">
                            <div className="w-full h-full flex flex-col gap-6 mt-10">
                                {activeSection.gifs.length > 1 && (
                                    <div className="flex flex-wrap gap-3 justify-center flex-shrink-0">
                                        {activeSection.gifs.map((gif, index) => (
                                            <button
                                                key={index}
                                                onClick={() => setSelectedGifIndex(index)}
                                                className={cn(
                                                    "px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer",
                                                    selectedGifIndex === index
                                                        ? `text-white shadow-md bg-purple-100 text-purple-700 border border-purple-200`
                                                        : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200",
                                                )}
                                            >
                                                {gif.label}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <div className="flex-1 flex gap-6 min-h-0">
                                    {/* Container do GIF - 80% */}
                                    <div className="w-[80%] bg-transparent flex items-center justify-center">
                                        <img
                                            src={activeSection.gifs[selectedGifIndex].src}
                                            alt={`GIF da pergunta ${activeSection.title}`}
                                            className="max-w-full max-h-[65vh] w-auto h-auto rounded-xl "
                                        />
                                    </div>

                                    {/* Card com texto explicativo - 20% */}
                                    <div className="w-[20%] flex flex-col gap-4">
                                        <div className="bg-white rounded-xl p-6 shadow-sm border border-purple-200 flex-1 flex flex-col justify-center">
                                            <div className={cn(
                                                "p-4 rounded-full w-fit mb-4",
                                                `bg-purple-100 text-${activeSection.color}-600 `
                                            )}>
                                                {activeSection.icon}
                                            </div>
                                            <h3 className="text-xl font-bold text-gray-900 mb-3">
                                                {activeSection.title}
                                                {activeSection.gifs.length > 1 &&
                                                    ` - ${activeSection.gifs[selectedGifIndex].label}`}
                                            </h3>
                                            <p className="text-gray-600 leading-relaxed">
                                                {activeSection.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
};