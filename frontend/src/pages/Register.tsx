import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "motion/react";
import { 
  UserPlus, 
  Mail, 
  Lock, 
  User,
  ArrowLeft,
  Trophy
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { registerSchema, type RegisterFormData } from "../utils/validations";
import { GoogleLoginButton } from "../components/buttons/GoogleLoginButton";

export const Register = () => {
  const { register: registerUser, isRegistering, registerError } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
      });
      navigate("/dashboard");
    } catch (error) {
      console.error("Register error:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 overflow-hidden relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <motion.div 
        className="absolute top-20 right-10 w-32 h-32 bg-green-400 rounded-full opacity-20 blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          x: [0, -30, 0],
          y: [0, 30, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div 
        className="absolute bottom-20 left-10 w-40 h-40 bg-blue-400 rounded-full opacity-20 blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          x: [0, 40, 0],
          y: [0, -40, 0],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {[...Array(15)].map((_, i) => (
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

      <div className="relative z-10 w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-4"
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="text-white/80 hover:text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para inicio
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card className="bg-white/10 backdrop-blur-lg border-2 border-white/20 shadow-2xl">
            <CardHeader>
              <motion.div 
                className="flex justify-center mb-2"
                animate={{ 
                  scale: [1, 1.1, 1],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <Trophy className="w-12 h-12 text-amber-400" />
              </motion.div>
              <CardTitle className="text-center text-3xl font-bold text-white">
                Comece sua jornada!
              </CardTitle>
              <p className="text-center text-purple-200 mt-2">
                Crie sua conta e comece a criar apresentações interativas.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-center">
                <GoogleLoginButton />
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/20" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-transparent text-purple-200">
                    Ou crie com email
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-purple-200 mb-1"
                  >
                    Nome completo
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-300" />
                    <Input
                      id="name"
                      type="text"
                      {...register("name")}
                      className={`pl-10 bg-white/20 border-2 border-white/30 text-white placeholder:text-white/50 ${
                        errors.name && "border-red-400"
                      }`}
                      placeholder="Seu nome completo"
                    />
                  </div>
                  {errors.name && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-300 mt-1"
                    >
                      {errors.name.message}
                    </motion.p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-purple-200 mb-1"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-300" />
                    <Input
                      id="email"
                      type="email"
                      {...register("email")}
                      className={`pl-10 bg-white/20 border-2 border-white/30 text-white placeholder:text-white/50 ${
                        errors.email && "border-red-400"
                      }`}
                      placeholder="seu@email.com"
                    />
                  </div>
                  {errors.email && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-300 mt-1"
                    >
                      {errors.email.message}
                    </motion.p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-purple-200 mb-1"
                  >
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-300" />
                    <Input
                      id="password"
                      type="password"
                      {...register("password")}
                      className={`pl-10 bg-white/20 border-2 border-white/30 text-white placeholder:text-white/50 ${
                        errors.password && "border-red-400"
                      }`}
                      placeholder="Mínimo 6 caracteres"
                    />
                  </div>
                  {errors.password && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-300 mt-1"
                    >
                      {errors.password.message}
                    </motion.p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-purple-200 mb-1"
                  >
                    Confirmar senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-300" />
                    <Input
                      id="confirmPassword"
                      type="password"
                      {...register("confirmPassword")}
                      className={`pl-10 bg-white/20 border-2 border-white/30 text-white placeholder:text-white/50 ${
                        errors.confirmPassword && "border-red-400"
                      }`}
                      placeholder="Confirme sua senha"
                    />
                  </div>
                  {errors.confirmPassword && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-red-300 mt-1"
                    >
                      {errors.confirmPassword.message}
                    </motion.p>
                  )}
                </div>

                {registerError && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-sm text-red-300 bg-red-500/20 p-3 rounded-lg border border-red-500/30"
                  >
                    {registerError.response?.data?.error || "Erro ao criar conta"}
                  </motion.div>
                )}

                <Button 
                  type="submit" 
                  disabled={isRegistering}
                  className="w-full py-6 text-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white border-0 shadow-lg transition-all transform hover:scale-105 disabled:opacity-50"
                >
                  {isRegistering ? (
                    <>
                      <UserPlus className="w-5 h-5 mr-2" />
                      Criando conta...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5 mr-2" />
                      Criar conta
                    </>
                  )}
                </Button>
              </form>

              <div className="text-center">
                <span className="text-purple-200">Já tem uma conta? </span>
                <Link 
                  to="/login" 
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  Fazer login
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};