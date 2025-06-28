import { z } from "zod";

// Schema para os dados BRUTOS que vêm da sua API
export const ApiWorkflowSchema = z.object({
  TITLE: z.string(),
  description: z.string().nullable().optional(),
  WORKFLOW_CODE: z.string(), // O JSON do workflow como uma string
});

// Schema para a resposta completa da API (um array de workflows)
export const ApiResponseSchema = z.array(ApiWorkflowSchema);
export type Workflow = z.infer<typeof ApiWorkflowSchema>;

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
