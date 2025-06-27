import { Workflow, ParsedWorkflow, parsedWorkflowSchema } from "@shared/schema";

export const parseWorkflowData = (workflow: Workflow): ParsedWorkflow | null => {
  try {
    const parsed = JSON.parse(workflow.workflow);
    return parsedWorkflowSchema.parse(parsed);
  } catch (error) {
    console.error("Failed to parse workflow data:", error);
    return null;
  }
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
