import { Workflow, ParsedWorkflow, parsedWorkflowSchema } from "@shared/schema";

export const parseWorkflowData = (workflow: Workflow): ParsedWorkflow | null => {
  try {
    // Extract JSON from workflow string, removing "WORKFLOW CODE:" prefix
    let workflowJson = workflow.workflow;
    if (workflowJson.startsWith('WORKFLOW CODE:')) {
      workflowJson = workflowJson.replace('WORKFLOW CODE:', '').trim();
    }
    
    const parsed = JSON.parse(workflowJson);
    return parsedWorkflowSchema.parse(parsed);
  } catch (error) {
    console.error("Failed to parse workflow data:", error);
    return null;
  }
};

export const cleanTitle = (title: string): string => {
  return title.replace(/^TITLE:\s*/, '').trim();
};

export const cleanDescription = (description: string): string => {
  // Remove DESCRIPTION: prefix and parse JSON if present
  let cleanDesc = description.replace(/^DESCRIPTION:\s*/, '').trim();
  
  try {
    const parsed = JSON.parse(cleanDesc);
    // Check if it's the empty template structure
    if (parsed.task === null && parsed.why === null && parsed.main_use_cases === null) {
      return 'No description available for this workflow.';
    }
    
    // Build a readable description from the JSON structure
    const parts = [];
    if (parsed.task) parts.push(`Task: ${parsed.task}`);
    if (parsed.why) parts.push(`Purpose: ${parsed.why}`);
    if (parsed.main_use_cases) parts.push(`Use cases: ${parsed.main_use_cases}`);
    
    return parts.length > 0 ? parts.join(' | ') : 'No description available for this workflow.';
  } catch {
    // If not JSON, return as is (already cleaned of prefix)
    return cleanDesc || 'No description available for this workflow.';
  }
};

export const getWorkflowJson = (workflow: Workflow): string => {
  // Remove "WORKFLOW CODE:" prefix when copying
  let workflowJson = workflow.workflow;
  if (workflowJson.startsWith('WORKFLOW CODE:')) {
    workflowJson = workflowJson.replace('WORKFLOW CODE:', '').trim();
  }
  return workflowJson;
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const result = document.execCommand('copy');
      document.body.removeChild(textArea);
      return result;
    } catch (fallbackErr) {
      console.error('Failed to copy to clipboard:', fallbackErr);
      return false;
    }
  }
};
