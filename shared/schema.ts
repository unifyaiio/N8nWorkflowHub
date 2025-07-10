import { z } from "zod";

// Schema para os dados BRUTOS que vêm da sua API
export const ApiWorkflowSchema = z.object({
  TITLE: z.string(),
  description: z.string().nullable().optional(),
  workflow: z.string(), // O JSON do workflow como uma string
  link: z.string().optional(), // URL do workflow no n8n.io
});

// Schema para a resposta completa da API (um array de workflows)
export const ApiResponseSchema = z.array(ApiWorkflowSchema);
export type Workflow = z.infer<typeof ApiWorkflowSchema>;

export const PaginationSchema = z.object({
  currentPage: z.number(),
  totalPages: z.number(),
  totalWorkflows: z.number(),
  limit: z.number(),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

export const PaginatedWorkflowResponseSchema = z.object({
  workflows: z.array(ApiWorkflowSchema),
  pagination: PaginationSchema,
});

export type PaginatedWorkflowResponse = z.infer<typeof PaginatedWorkflowResponseSchema>;

// Schema para o JSON que está DENTRO de WORKFLOW_CODE
export const ParsedDataSchema = z.object({
  meta: z.object({
    instanceId: z.string().optional(),
  }).optional(),
  nodes: z.array(z.any()).optional(),
});

// Schema para o OBJETO FINAL que seus componentes React usarão
export const ParsedWorkflowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  nodes: z.array(z.any()),
  workflowJsonString: z.string(), // Incluímos o JSON original para o viewer e a cópia
});

export type ParsedWorkflow = z.infer<typeof ParsedWorkflowSchema>;

// Schema para login
export const LoginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Senha é obrigatória"),
});

export type LoginData = z.infer<typeof LoginSchema>;

// Schema para resposta de login (baseado no exemplo real)
export const LoginResponseSchema = z.array(z.object({
  message: z.string(),
  token: z.string(),
}));

export type LoginResponse = z.infer<typeof LoginResponseSchema>;
