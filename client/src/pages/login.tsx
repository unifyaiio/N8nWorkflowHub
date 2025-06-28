import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { LoginSchema, LoginData } from "@shared/schema";
import { Eye, EyeOff, LogIn, Workflow } from "lucide-react";

interface LoginProps {
  onLogin: (token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const form = useForm<LoginData>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginData) => {
    setIsLoading(true);
    
    try {
      const response = await fetch('https://api.yner.io/webhook/n8n_login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        
        // A resposta é um array com um objeto contendo message e token
        if (Array.isArray(result) && result.length > 0 && result[0].token) {
          const loginData = result[0];
          
          toast({
            title: loginData.message || "Login realizado com sucesso!",
            description: "Redirecionando para a página principal...",
          });
          
          // Salvar o token no localStorage
          localStorage.setItem('auth_token', loginData.token);
          
          // Chamar a função de login passada como prop
          onLogin(loginData.token);
        } else {
          toast({
            title: "Erro no login",
            description: "Token não recebido do servidor",
            variant: "destructive",
          });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({
          title: "Erro no login",
          description: errorData.message || "Credenciais inválidas",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro no login:', error);
      toast({
        title: "Erro de conexão",
        description: "Não foi possível conectar ao servidor",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" 
         style={{ backgroundColor: "var(--n8n-bg)" }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-xl mx-auto mb-4 flex items-center justify-center"
               style={{ backgroundColor: "var(--n8n-orange)" }}>
            <Workflow className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2" style={{ color: "var(--n8n-text)" }}>
            n8n Workflows
          </h1>
          <p className="text-gray-500">
            Entre com seus dados para acessar os workflows
          </p>
        </div>

        <Card className="border" 
              style={{ 
                backgroundColor: "var(--n8n-surface)", 
                borderColor: "var(--n8n-border)" 
              }}>
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-center" style={{ color: "var(--n8n-text)" }}>
              Fazer Login
            </CardTitle>
          </CardHeader>
        
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel style={{ color: "var(--n8n-text)" }}>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="seu@email.com"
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
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel style={{ color: "var(--n8n-text)" }}>Senha</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Digite sua senha"
                            className="border focus:ring-1 focus:border-transparent pr-10"
                            style={{
                              backgroundColor: "var(--n8n-bg)",
                              borderColor: "var(--n8n-border)",
                              color: "var(--n8n-text)",
                              '--tw-ring-color': "var(--n8n-orange)",
                            } as any}
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4 text-gray-400" />
                            ) : (
                              <Eye className="h-4 w-4 text-gray-400" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              
              <CardFooter>
                <Button
                  type="submit"
                  className="w-full text-white"
                  style={{ backgroundColor: "var(--n8n-orange)" }}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Entrando...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4 mr-2" />
                      Entrar
                    </>
                  )}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
}