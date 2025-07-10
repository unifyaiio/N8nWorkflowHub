import { z } from "zod";
import { Workflow, ParsedWorkflow, ApiWorkflowSchema, ParsedDataSchema } from "@shared/schema";

/**
 * Parses the raw workflow data from the API.
 * This function validates the incoming object and then parses the nested JSON string
 * within the WORKFLOW_CODE property to extract detailed information.
 * It's designed to be safe and not crash the app if the data is malformed.
 *
 * @param {any} rawWorkflow - The raw workflow object from the API fetch.
 * @returns {ParsedWorkflow | null} - A clean, parsed workflow object or null if validation fails.
 */
export const parseWorkflowData = (rawWorkflow: any): ParsedWorkflow | null => {
  // Use safeParse on the main object to avoid throwing errors on invalid data.
  const initialParse = ApiWorkflowSchema.safeParse(rawWorkflow);

  if (!initialParse.success) {
    console.error("Failed to parse initial workflow object:", {
      title: rawWorkflow?.TITLE,
      error: initialParse.error.issues,
    });
    return null;
  }

  try {
    // Clean the workflow string by removing the "WORKFLOW CODE:" prefix
    const rawWorkflowString = initialParse.data.workflow;
    const cleanedWorkflowString = rawWorkflowString.replace(/^WORKFLOW CODE:\s*/, '').trim();
    const innerJson = JSON.parse(cleanedWorkflowString);

    // Now, validate the *inner* JSON data against the parsed schema.
    const parsedResult = ParsedDataSchema.safeParse(innerJson);

    if (!parsedResult.success) {
      console.error("Failed to parse inner workflow JSON:", {
        title: initialParse.data.TITLE,
        error: parsedResult.error.issues,
      });
      return null;
    }

    const parsedData = parsedResult.data;

    // Extract tags from the description text using a regular expression.
    const description = initialParse.data.description || "";
    const useCasesMatch = description.match(/Main use cases:\s*([\s\S]*)/i);
    const tags = useCasesMatch
      ? useCasesMatch[1].split(',').map(tag => tag.replace(/\*\*/g, '').trim()).filter(Boolean)
      : [];

    // Combine all data into our final, structured object for the frontend.
    return {
      id: parsedData.meta?.instanceId || 'N/A',
      name: cleanTitle(initialParse.data.TITLE),
      description: initialParse.data.description || 'No description available for this workflow.',
      tags,
      nodes: parsedData.nodes || [],
      // Keep the cleaned JSON string for the copy function
      workflowJsonString: cleanedWorkflowString 
    };
  } catch (error) {
    console.error("Error parsing WORKFLOW_CODE JSON string:", error);
    return null;
  }
};

/**
 * Cleans the title string by removing the "TITLE: " prefix if it exists.
 * @param {string | null | undefined} title - The raw title.
 * @returns {string} - The cleaned title.
 */
export const cleanTitle = (title: string | null | undefined): string => {
  if (!title) return "Untitled Workflow";
  return title.replace(/^TITLE:\s*/, '').trim();
};

/**
 * Cleans the description string, handling both plain text and structured JSON.
 * @param {string | null | undefined} description - The raw description.
 * @returns {string} - A readable description.
 */
export const cleanDescription = (description: string | null | undefined): string => {
  if (!description) {
    return 'No description available for this workflow.';
  }

  const cleanDesc = description.replace(/^DESCRIPTION:\s*/, '').trim();

  try {
    // Check if the description is a JSON object string
    const parsed = JSON.parse(cleanDesc);
    if (typeof parsed === 'object' && parsed !== null) {
      const parts: string[] = [];
      if (parsed.task) parts.push(`Task: ${parsed.task.replace(/\*\*/g, '').trim()}`);
      if (parsed.why) parts.push(`Purpose: ${parsed.why.replace(/\*\*/g, '').trim()}`);
      if (parsed.main_use_cases) parts.push(`Use Cases: ${parsed.main_use_cases.replace(/\*\*/g, '').trim()}`);

      return parts.length > 0 ? parts.join(' | ') : 'No specific details provided.';
    }
    return cleanDesc; // It's a JSON primitive (like a string "null"), so return the cleaned string
  } catch (e) {
    // If it's not a valid JSON, it's just plain text.
    return cleanDesc;
  }
};

/**
 * Takes a parsed workflow object and returns the prettified JSON string for copying.
 * @param {ParsedWorkflow} parsedWorkflow - The parsed workflow object.
 * @returns {string} - The prettified JSON string.
 */
export const getWorkflowJson = (parsedWorkflow: ParsedWorkflow): string => {
  try {
    const jsonObject = JSON.parse(parsedWorkflow.workflowJsonString);
    return JSON.stringify(jsonObject, null, 2); // Pretty-print with 2-space indentation
  } catch (error) {
    console.error("Error formatting JSON for clipboard:", error);
    return parsedWorkflow.workflowJsonString; // Fallback to the raw string
  }
};

/**
 * Copies a given text string to the user's clipboard.
 * Includes a fallback method for older browsers.
 * @param {string} text - The text to copy.
 * @returns {Promise<boolean>} - True if successful, false otherwise.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (!navigator.clipboard) {
    // Fallback for non-secure contexts or older browsers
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
      console.error('Fallback clipboard copy failed:', fallbackErr);
      return false;
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
};
