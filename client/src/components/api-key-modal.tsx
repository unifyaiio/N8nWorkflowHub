import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { X, Key, ExternalLink, Info, Edit } from "lucide-react";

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
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [existingCredentials, setExistingCredentials] = useState<{apiKey: string, baseUrl: string} | null>(null);
  const { toast } = useToast();

  const form = useForm<ApiKeyData>({
    resolver: zodResolver(ApiKeySchema),
    defaultValues: {
      apiKey: "",
      baseUrl: "",
    },
  });

  // Function to fetch existing credentials
  const fetchExistingCredentials = async () => {
    setIsInitialLoading(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/verify-n8n', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0 && data[0].n8n_base_url && data[0].n8n_api_key) {
          const credentials = {
            apiKey: data[0].n8n_api_key,
            baseUrl: data[0].n8n_base_url
          };
          setExistingCredentials(credentials);
          // Set form values with existing data
          form.setValue('baseUrl', credentials.baseUrl);
          form.setValue('apiKey', credentials.apiKey);
          setIsEditing(false);
        } else {
          setExistingCredentials(null);
          setIsEditing(true);
        }
      } else if (response.status === 401) {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return;
      } else {
        setExistingCredentials(null);
        setIsEditing(true);
      }
    } catch (error) {
      console.error('Error fetching existing credentials:', error);
      if (error instanceof Error && error.message.includes('401')) {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return;
      }
      setExistingCredentials(null);
      setIsEditing(true);
    } finally {
      setIsInitialLoading(false);
    }
  };

  // Fetch credentials when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchExistingCredentials();
    } else {
      // Reset states when modal closes
      setIsInitialLoading(true);
      setIsEditing(false);
      setExistingCredentials(null);
    }
  }, [isOpen]);

  const onSubmit = async (data: ApiKeyData) => {
    setIsLoading(true);
    
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/set-n8n-api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          apiKey: data.apiKey,
          baseUrl: data.baseUrl
        }),
      });

      if (response.ok) {
        toast({
          title: "API Key configurada com sucesso!",
          description: "Suas credenciais do n8n foram salvas.",
        });
        
        // Refresh credentials and switch to view mode
        await fetchExistingCredentials();
        setIsEditing(false);
      } else if (response.status === 401) {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return;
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

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (existingCredentials) {
      // Reset form to existing values
      form.setValue('baseUrl', existingCredentials.baseUrl);
      form.setValue('apiKey', existingCredentials.apiKey);
      setIsEditing(false);
    } else {
      onClose();
    }
  };

  // Function to mask API key
  const maskApiKey = (apiKey: string) => {
    return '*'.repeat(apiKey.length);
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
                {existingCredentials && !isEditing ? "Credenciais n8n" : "Configurar API Key"}
              </DialogTitle>
            </div>
            {existingCredentials && !isEditing && (
              <Button variant="ghost" size="sm" onClick={handleEdit}>
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </Button>
            )}
          </div>
          <DialogDescription className="text-gray-500">
            {existingCredentials && !isEditing 
              ? "Your configured n8n credentials" 
              : "Configure your n8n credentials for full integration"
            }
          </DialogDescription>
        </DialogHeader>

        {isInitialLoading ? (
          // Loading State - Show spinner while fetching credentials
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2" 
                 style={{ borderColor: "var(--n8n-orange)" }}></div>
            <p className="text-sm text-gray-500">Carregando credenciais...</p>
          </div>
        ) : existingCredentials && !isEditing ? (
          // View Mode - Display existing credentials
          (<div className="space-y-4">
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--n8n-text)" }}>API Key</label>
              <div className="mt-1 p-3 border rounded-md" style={{ 
                backgroundColor: "var(--n8n-bg)", 
                borderColor: "var(--n8n-border)" 
              }}>
                <span className="text-sm" style={{ color: "var(--n8n-text)" }}>
                  {maskApiKey(existingCredentials.apiKey)}
                </span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--n8n-text)" }}>Base URL</label>
              <div className="mt-1 p-3 border rounded-md" style={{ 
                backgroundColor: "var(--n8n-bg)", 
                borderColor: "var(--n8n-border)" 
              }}>
                <span className="text-sm" style={{ color: "var(--n8n-text)" }}>
                  {existingCredentials.baseUrl}
                </span>
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose}>Close</Button>
            </DialogFooter>
          </div>)
        ) : (
          // Edit Mode - Form for editing/adding credentials
          (<Form {...form}>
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
                        placeholder="Enter your n8n API Key"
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
                      The API URL of your n8n instance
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
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancel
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
                      Saving...
                    </>
                  ) : (
                    <>
                      <Key className="h-4 w-4 mr-2" />
                      Save API Key
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>)
        )}
      </DialogContent>
    </Dialog>
  );
}