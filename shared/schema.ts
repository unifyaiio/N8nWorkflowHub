import { z } from "zod";

// N8N Workflow schema based on the provided API data structure
export const workflowSchema = z.object({
  TITLE: z.string(),
  description: z.string(),
  workflow: z.string(), // JSON string containing the actual workflow data
});

export const workflowResponseSchema = z.array(workflowSchema);

export type Workflow = z.infer<typeof workflowSchema>;
export type WorkflowResponse = z.infer<typeof workflowResponseSchema>;

// Parsed workflow data schema for internal use
export const parsedWorkflowSchema = z.object({
  id: z.string(),
  meta: z.object({
    instanceId: z.string().optional(),
    templateCredsSetupCompleted: z.boolean().optional(),
  }).optional(),
  name: z.string(),
  tags: z.array(z.string()).optional(),
  nodes: z.array(z.any()).optional(),
});

export type ParsedWorkflow = z.infer<typeof parsedWorkflowSchema>;
