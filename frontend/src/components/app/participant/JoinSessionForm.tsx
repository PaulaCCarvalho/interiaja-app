import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Label } from "../../ui/label";
import { Input } from "../../ui/input";
import { Button } from "../../ui/button";
import { Spinner } from "../../ui/spinner";

const joinSessionSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(50, "Nome muito longo"),
});

type JoinSessionFormData = z.infer<typeof joinSessionSchema>;

interface JoinSessionFormProps {
  onSubmit: (data: JoinSessionFormData) => void;
  isSubmitting?: boolean;
  participantCount?: number;
  presentationTitle?: string;
  pinCode?: string;
  connectionState?: string;
}

export const JoinSessionForm: React.FC<JoinSessionFormProps> = ({
  onSubmit,
  isSubmitting = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinSessionFormData>({
    resolver: zodResolver(joinSessionSchema),
    defaultValues: {
      name: "",
    },
  });

  return (
    <Card className="w-full max-w-md z-50">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold text-gray-900">
          Como gostaria de ser chamado?
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-medium text-gray-700">
              Seu nome
            </Label>
            <Input
              id="name"
              placeholder="Insira seu nome"
              {...register("name")}
              disabled={isSubmitting}
              className="w-full"
            />
            {errors.name && (
              <p className="text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <Spinner className="mr-2" />
                Entrando...
              </>
            ) : (
              "Entrar na Apresentação"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
