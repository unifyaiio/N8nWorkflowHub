import { z } from "zod";

// Schema para os dados BRUTOS que vêm da sua API
export const ApiWorkflowSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  tags: z.string().nullable().optional(),
  link: z.string(),
  // Legacy fields for backward compatibility
  TITLE: z.string().optional(),
  workflow: z.string().optional(), // O JSON do workflow como uma string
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
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export type LoginData = z.infer<typeof LoginSchema>;

// Schema para resposta de login (baseado no exemplo real)
export const LoginResponseSchema = z.array(z.object({
  message: z.string(),
  token: z.string(),
}));

export type LoginResponse = z.infer<typeof LoginResponseSchema>;

// Schema para registro
export const RegisterSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type RegisterData = z.infer<typeof RegisterSchema>;

// Schema para usuário
export const UserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  password: z.string(),
  createdAt: z.date().optional(),
});

export type User = z.infer<typeof UserSchema>;

// Schema para inserção de usuário
export const InsertUserSchema = UserSchema.omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof InsertUserSchema>;

// Tabela de usuários para Drizzle (placeholder - será implementado se necessário)
export const users = {
  id: "number",
  email: "string", 
  password: "string",
  createdAt: "date"
} as const;

// Schema for plan response
export const PlanResponseSchema = z.object({
  plan: z.string(),
  limit: z.string(),
});

export const PlanArrayResponseSchema = z.array(PlanResponseSchema);
export type PlanResponse = z.infer<typeof PlanResponseSchema>;
