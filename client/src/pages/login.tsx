import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { LoginSchema, LoginData, RegisterSchema, RegisterData } from "@shared/schema";
import { Eye, EyeOff, LogIn, Workflow, UserPlus } from "lucide-react";

interface LoginProps {
  onLogin: (token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const { toast } = useToast();

  // Função para extrair email da URL
  const getEmailFromUrl = () => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('email') || '';
  };

  const loginForm = useForm<LoginData>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: getEmailFromUrl(),
      password: "",
    },
  });

  const registerForm = useForm<RegisterData>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      email: getEmailFromUrl(),
      password: "",
      confirmPassword: "",
    },
  });

  // Preencher email se estiver na URL
  useEffect(() => {
    const emailFromUrl = getEmailFromUrl();
    if (emailFromUrl) {
      loginForm.setValue('email', emailFromUrl);
      registerForm.setValue('email', emailFromUrl);
    }
  }, [loginForm, registerForm]);

  const onLoginSubmit = async (data: LoginData) => {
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
            description: "E-mail ou senha inválidos",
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

  const onRegisterSubmit = async (data: RegisterData) => {
    setIsLoading(true);
    
    try {
      const response = await fetch('https://api.yner.io/webhook/n8n_register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        
        // A resposta é um array com um objeto contendo message e token
        if (Array.isArray(result) && result.length > 0 && result[0].token) {
          const registerData = result[0];
          
          toast({
            title: registerData.message || "Registro realizado com sucesso!",
            description: "Redirecionando para a página principal...",
          });
          
          // Salvar o token no localStorage
          localStorage.setItem('auth_token', registerData.token);
          
          // Chamar a função de login passada como prop
          onLogin(registerData.token);
        } else {
          toast({
            title: "Erro no registro",
            description: "Não foi possível criar a conta",
            variant: "destructive",
          });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({
          title: "Erro no registro",
          description: errorData.message || "Não foi possível criar a conta",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Erro no registro:', error);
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Registrar</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl text-center" style={{ color: "var(--n8n-text)" }}>
                  Fazer Login
                </CardTitle>
                <CardDescription className="text-center text-gray-500">
                  Entre com suas credenciais para acessar
                </CardDescription>
              </CardHeader>
            
              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)}>
                  <CardContent className="space-y-4">
                    <FormField
                      control={loginForm.control}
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
                      control={loginForm.control}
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
            </TabsContent>

            <TabsContent value="register">
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl text-center" style={{ color: "var(--n8n-text)" }}>
                  Criar Conta
                </CardTitle>
                <CardDescription className="text-center text-gray-500">
                  Registre-se para acessar os workflows
                </CardDescription>
              </CardHeader>
            
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)}>
                  <CardContent className="space-y-4">
                    <FormField
                      control={registerForm.control}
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
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel style={{ color: "var(--n8n-text)" }}>Senha</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="Digite sua senha (mínimo 6 caracteres)"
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

                    <FormField
                      control={registerForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel style={{ color: "var(--n8n-text)" }}>Confirmar Senha</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Confirme sua senha"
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
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              >
                                {showConfirmPassword ? (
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
                          Registrando...
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Criar Conta
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}