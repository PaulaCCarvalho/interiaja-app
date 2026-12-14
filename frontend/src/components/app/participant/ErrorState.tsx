import { AlertCircle } from "lucide-react";
import { Card, CardContent } from "../../ui/card";
import { Button } from "../../ui/button";
import { useNavigate } from "react-router-dom";

interface ErrorStateProps {
  title: string;
  message: string;
  pinCode?: string;
  onRetry?: () => void;
  showGoHomeButton?: boolean;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  pinCode,
  onRetry,
  showGoHomeButton,
}) => {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate("/");
  };

  return (
    <Card className="w-full max-w-md">
      <CardContent className="p-8 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
        <p className="text-gray-600 mb-4">{message}</p>
        {pinCode && <p className="text-gray-400">Código: {pinCode}</p>}
        {onRetry && (
          <Button onClick={onRetry} className="mt-4">
            Tentar Novamente
          </Button>
        )}
        {showGoHomeButton && (
          <Button onClick={handleGoHome} className="mt-4" variant="outline">
            Voltar ao Início
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
