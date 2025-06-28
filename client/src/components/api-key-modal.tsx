import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { X, Key, ExternalLink, Info } from "lucide-react";

const ApiKeySchema = z.object({
  apiKey: z.string().min(1, "API Key é obrigatória"),
  baseUrl: z.string().url("Base URL deve ser uma URL válida").min(1, "Base URL é obrigatória"),
});

type ApiKeyData = z.infer<typeof ApiKeySchema>;

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ApiKeyModal({ isOpen, onClose }: ApiKeyModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<ApiKeyData>({
    resolver: zodResolver(ApiKeySchema),
    defaultValues: {
      apiKey: "",
      baseUrl: "",
    },
  });

  const onSubmit = async (data: ApiKeyData) => {
    setIsLoading(true);
    
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('https://api.yner.io/webhook/set_n8n_api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast({
          title: "API Key configurada com sucesso!",
          description: "Suas credenciais do n8n foram salvas.",
        });
        
        form.reset();
        onClose();
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({
          title: "Erro ao configurar API Key",
          description: errorData.message || "Não foi possível salvar as credenciais",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro ao configurar API Key:', error);
      toast({
        title: "Erro de conexão",
        description: "Não foi possível conectar ao servidor",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDocs = () => {
    window.open('https://docs.n8n.io/api/authentication/?utm_source=n8n_app&utm_medium=credential_settings&utm_campaign=create_new_credentials_modal', '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]" 
                     style={{ 
                       backgroundColor: "var(--n8n-surface)", 
                       borderColor: "var(--n8n-border)" 
                     }}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                   style={{ backgroundColor: "var(--n8n-orange)" }}>
                <Key className="h-4 w-4 text-white" />
              </div>
              <DialogTitle style={{ color: "var(--n8n-text)" }}>
                Adicionar API Key
              </DialogTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-gray-500">
            Configure suas credenciais do n8n para integração completa
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel style={{ color: "var(--n8n-text)" }}>API Key</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Digite sua API Key do n8n"
                      className="border focus:ring-1 focus:border-transparent"
                      style={{
                        backgroundColor: "var(--n8n-bg)",
                        borderColor: "var(--n8n-border)",
                        color: "var(--n8n-text)",
                        '--tw-ring-color': "var(--n8n-orange)",
                      } as any}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="baseUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center space-x-2" style={{ color: "var(--n8n-text)" }}>
                    <span>Base URL</span>
                    <div className="group relative">
                      <Info className="h-4 w-4 text-gray-400 cursor-help" />
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-sm text-white bg-gray-900 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                        The API URL of the n8n instance
                      </div>
                    </div>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://your-n8n-instance.com"
                      className="border focus:ring-1 focus:border-transparent"
                      style={{
                        backgroundColor: "var(--n8n-bg)",
                        borderColor: "var(--n8n-border)",
                        color: "var(--n8n-text)",
                        '--tw-ring-color': "var(--n8n-orange)",
                      } as any}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-gray-500 text-sm">
                    A URL da API da sua instância do n8n
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center space-x-2 pt-2">
              <Button
                type="button"
                variant="link"
                onClick={handleOpenDocs}
                className="text-sm p-0 h-auto"
                style={{ color: "var(--n8n-orange)" }}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Need help filling out these fields? Open docs
              </Button>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="text-white"
                style={{ backgroundColor: "var(--n8n-orange)" }}
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Salvando...
                  </>
                ) : (
                  <>
                    <Key className="h-4 w-4 mr-2" />
                    Salvar API Key
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}