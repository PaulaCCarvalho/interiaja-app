import { useState } from "react";
import { motion } from "motion/react";
import { AlertDialogCustom } from "../components/dialog/AlertDialog";

export const AlertDemo = () => {
  const [openDialog, setOpenDialog] = useState<{
    isOpen: boolean;
    type: "warning" | "info" | "error" | "success";
  }>({
    isOpen: false,
    type: "info",
  });

  const demos = [
    {
      type: "info",
      label: "Info",
      color: "bg-blue-500 hover:bg-blue-600",
      description: "Informação geral",
    },
    {
      type: "success",
      label: "Sucesso",
      color: "bg-green-500 hover:bg-green-600",
      description: "Operação concluída",
    },
    {
      type: "warning",
      label: "Aviso",
      color: "bg-yellow-500 hover:bg-yellow-600",
      description: "Atenção necessária",
    },
    {
      type: "error",
      label: "Erro",
      color: "bg-red-500 hover:bg-red-600",
      description: "Falha na operação",
    },
  ] as const;

  const handleOpenDialog = (type: (typeof demos)[number]["type"]) => {
    setOpenDialog({
      isOpen: true,
      type,
    });
  };

  const handleCloseDialog = () => {
    setOpenDialog((prev) => ({ ...prev, isOpen: false }));
  };

  const handleConfirm = () => {};

  const getDialogContent = () => {
    switch (openDialog.type) {
      case "success":
        return {
          title: "Operação realizada com sucesso!",
          message: "Todos os dados foram salvos corretamente.",
        };
      case "error":
        return {
          title: "Erro ao processar",
          message: "Ocorreu um erro inesperado. Tente novamente mais tarde.",
        };
      case "warning":
        return {
          title: "Atenção!",
          message: "Esta ação não poderá ser desfeita. Deseja continuar?",
        };
      default:
        return {
          title: "Informação",
          message: "Esta é uma mensagem informativa para o usuário.",
        };
    }
  };

  const content = getDialogContent();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Alert Dialog Custom
          </h1>
          <p className="text-gray-600 text-lg">
            Clique nos botões abaixo para visualizar os diferentes tipos de
            alerta
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {demos.map((demo, index) => (
            <motion.div
              key={demo.type}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <button
                onClick={() => handleOpenDialog(demo.type)}
                className={`
                  w-full p-6 rounded-xl text-white font-semibold
                  ${demo.color} shadow-lg hover:shadow-xl
                  transition-all duration-300
                `}
              >
                <div className="text-2xl mb-2">{demo.label}</div>
                <div className="text-sm opacity-90">{demo.description}</div>
              </button>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {demos.map((demo) => (
            <div
              key={`card-${demo.type}`}
              className={`
                p-6 rounded-lg border-2 shadow-md
                ${demo.type === "info" && "border-indigo-200 bg-indigo-50"}
                ${demo.type === "success" && "border-emerald-200 bg-emerald-50"}
                ${demo.type === "warning" && "border-amber-200 bg-amber-50"}
                ${demo.type === "error" && "border-red-200 bg-red-50"}
              `}
            >
              <h3
                className={`text-lg font-semibold mb-2
                ${demo.type === "info" && "text-indigo-700"}
                ${demo.type === "success" && "text-emerald-700"}
                ${demo.type === "warning" && "text-amber-700"}
                ${demo.type === "error" && "text-red-700"}
              `}
              >
                {demo.label}
              </h3>
              <p className="text-gray-600 text-sm">
                {demo.description}. Clique no botão acima para ver o alerta
                completo com animações.
              </p>
            </div>
          ))}
        </motion.div>

        <AlertDialogCustom
          isOpen={openDialog.isOpen}
          onClose={handleCloseDialog}
          type={openDialog.type}
          title={content.title}
          message={content.message}
          confirmText="Confirmar"
          cancelText="Cancelar"
          onConfirm={handleConfirm}
          onCancel={() => {}}
          showCancel={
            openDialog.type !== "info" && openDialog.type !== "success"
          }
        />
      </div>
    </div>
  );
};
