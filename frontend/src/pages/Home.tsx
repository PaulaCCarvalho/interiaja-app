import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Users,
  LogIn,
  UserPlus,
  ArrowRight,
  Sparkles,
  Zap,
  Trophy,
  Target,
  Gamepad2,
  ChartNoAxesCombined,
  LoaderCircle,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { useAuth } from "../hooks/useAuth";

export const Home = () => {
  const navigate = useNavigate();
  const { isLoggedIn, isLoading } = useAuth();
  const [pinCode, setPinCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    if (!isLoading && isLoggedIn) {
      navigate("/dashboard");
    }
  }, [isLoggedIn, isLoading, navigate]);

  const handleJoinSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinCode.trim()) {
      setIsJoining(true);
      setTimeout(() => {
        navigate(`/pin/${pinCode}`);
      }, 500);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="w-12 h-12 text-amber-400" />
          </motion.div>
          <div className="text-lg text-purple-200">Carregando...</div>
        </div>
      </div>
    );
  }

  const floatingAnimation = {
    initial: { y: 0 },
    animate: {
      y: [-10, 10, -10],
      transition: {
        duration: 4,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  };

  const features = [
    { icon: Zap, text: "Respostas em tempo real", color: "text-amber-500" },
    {
      icon: ChartNoAxesCombined,
      text: "Relatórios de desempenho",
      color: "text-purple-500",
    },
    { icon: Target, text: "Perguntas interativas", color: "text-green-500" },
    {
      icon: Sparkles,
      text: "Geração de perguntas automatizadas",
      color: "text-blue-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 overflow-hidden relative">
      <motion.div
        className="absolute top-20 left-10 w-32 h-32 bg-amber-400 rounded-full opacity-20 blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 30, 0],
          y: [0, -30, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="absolute bottom-20 right-10 w-40 h-40 bg-pink-400 rounded-full opacity-20 blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          x: [0, -40, 0],
          y: [0, 40, 0],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-white rounded-full opacity-30"
          initial={{
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
          }}
          animate={{
            y: [null, -30, 30, -30],
            x: [null, 30, -30, 30],
          }}
          transition={{
            duration: 5 + Math.random() * 5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: Math.random() * 2,
          }}
        />
      ))}

      <div className="relative z-10 container mx-auto px-4 py-8 min-h-screen flex items-center justify-center">
        <div className="w-full max-w-6xl">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.div
              className="inline-block"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Sparkles className="w-16 h-16 text-amber-400 mx-auto mb-4" />
            </motion.div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-4">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400">
                interIAja
              </span>
            </h1>
            <p className="text-xl text-purple-200">
              Onde o público vira protagonista!
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 items-start">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className="bg-white/10 backdrop-blur-lg border-2 border-white/20 shadow-2xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-3xl text-white flex items-center gap-3">
                    <Gamepad2 className="w-8 h-8 text-amber-400" />
                    Entrar na Sessão
                  </CardTitle>
                  <CardDescription className="text-purple-200 text-lg">
                    Digite o código PIN fornecido pelo apresentador
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleJoinSession} className="space-y-6">
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder="Código da sessão"
                        value={pinCode}
                        onChange={(e) =>
                          setPinCode(e.target.value.toUpperCase())
                        }
                        maxLength={6}
                        className="text-center text-2xl py-6 bg-white/20 border-2 border-white/30 text-white placeholder:text-white/50 font-bold tracking-widest uppercase"
                        autoFocus
                      />
                      {pinCode.length > 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute right-3 top-1/2 -translate-y-1/2"
                        >
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                        </motion.div>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={!pinCode.trim() || isJoining}
                      className="w-full py-6 text-lg bg-gradient-to-r from-green-400 to-emerald-500 hover:from-green-500 hover:to-emerald-600 text-white border-0 shadow-lg transition-all transform hover:scale-105 disabled:opacity-50"
                    >
                      {isJoining ? (
                        <motion.div
                          animate={{ rotate: 360 }}
          
                        >
                          <LoaderCircle className="w-5 h-5 mr-2" />
                        </motion.div>
                      ) : (
                        <ArrowRight className="w-5 h-5 mr-2" />
                      )}
                      {isJoining ? "Entrando..." : "Entrar na sessão"}
                    </Button>
                  </form>

                  <div className="mt-8 grid grid-cols-2 gap-3">
                    {features.map((feature, index) => (
                      <motion.div
                        key={index}
                        className="flex items-center gap-2 text-white/80"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + index * 0.1 }}
                        whileHover={{ scale: 1.05, x: 5 }}
                      >
                        <feature.icon className={`w-4 h-4 ${feature.color}`} />
                        <span className="text-sm">{feature.text}</span>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg border-2 border-white/20 shadow-2xl">
                <CardContent className="p-8">
                  <motion.div
                    className="text-center"
                    animate={floatingAnimation}
                  >
                    <Trophy className="w-16 h-16 text-amber-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-white mb-3">
                      É apresentador?
                    </h2>
                    <p className="text-purple-200 mb-6">
                      Crie e gerencie suas próprias sessões de quiz
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <Button
                        size="lg"
                        onClick={() => navigate("/login")}
                        className="bg-white/20 hover:bg-white/30 text-white border-2 border-white/30 transition-all transform hover:scale-105"
                      >
                        <LogIn className="w-4 h-4 mr-2" />
                        Fazer Login
                      </Button>
                      <Button
                        size={"lg"}
                        onClick={() => navigate("/register")}
                        className="bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white border-0 transition-all transform hover:scale-105"
                      >
                        <UserPlus className="w-4 h-4 mr-2" />
                        Criar Conta
                      </Button>
                    </div>
                  </motion.div>
                </CardContent>
              </Card>

              <motion.div
                className="bg-gradient-to-r from-amber-400/10 to-orange-400/10 backdrop-blur-lg rounded-lg p-3 text-center border border-white/20"
                animate={{
                  scale: [1, 1.02, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <p className="text-white flex items-center justify-center gap-2">
                  <span className="text-sm">Pergunte, interaja, evolua!</span>
                </p>
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            className="mt-12 text-center text-purple-300 text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            <p className="flex items-center justify-center gap-2">
              Digite o código PIN e comece a aprender imediatamente!
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
};