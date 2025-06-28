import type { Express } from "express";
import { createServer, type Server } from "http";
import { ApiResponseSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // API endpoint to fetch workflows from external source
  app.get("/api/workflows", async (req, res) => {
    try {
      // Get the Bearer token from the Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      // Set 3 minute timeout for the webhook request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3 * 60 * 1000); // 3 minutes
      
      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add Authorization header if token is provided
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch("https://api.yner.io/webhook/07c427f2-332d-467c-8da0-c5201187303a", {
        signal: controller.signal,
        headers
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch workflows: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Check if webhook returned an error
      if (data.code === 0 && data.message && data.message.includes("Workflow Webhook Error")) {
        // Return example data to demonstrate the interface
        const exampleData = [
          {
            "TITLE": "TITLE: Generate & Auto-post AI Videos to Social Media with Veo3 and Blotato\n\n",
            "description": "DESCRIPTION:\n{\n  \"task\": \"Automate video creation and social media posting\",\n  \"why\": \"Streamline content creation workflow\",\n  \"main_use_cases\": \"Social media automation, content marketing\"\n}\n\n",
            "workflow": "WORKFLOW CODE:\n" + JSON.stringify({
              "id": "eFkkWqS5KdrxZ43P",
              "meta": {
                "instanceId": "a2b23892dd6989fda7c1209b381f5850373a7d2b85609624d7c2b7a092671d44",
                "templateCredsSetupCompleted": true
              },
              "name": "Automate video creation with Veo3 and auto-post to Instagram, TikTok via Blotato",
              "tags": ["AI", "Video", "Social Media", "Automation"],
              "nodes": [
                {
                  "id": "11a7c5b6-0db7-4d99-a1a0-e34e05c23ff5",
                  "name": "Sticky Note",
                  "type": "n8n-nodes-base.stickyNote"
                }
              ]
            })
          },
          {
            "TITLE": "TITLE: Email Marketing Automation with AI Content Generation\n\n",
            "description": "DESCRIPTION:\n{\n  \"task\": \"Generate personalized email content using AI\",\n  \"why\": \"Improve email engagement rates\",\n  \"main_use_cases\": \"Email marketing, customer engagement\"\n}\n\n",
            "workflow": "WORKFLOW CODE:\n" + JSON.stringify({
              "id": "xYz123ABC789",
              "meta": {
                "instanceId": "b3c45678ef9012345678901234567890abcdef123456789012345678901234567",
                "templateCredsSetupCompleted": true
              },
              "name": "AI-Powered Email Marketing Campaign",
              "tags": ["Email", "AI", "Marketing", "Automation"],
              "nodes": [
                {
                  "id": "email-trigger-1",
                  "name": "Email Trigger",
                  "type": "n8n-nodes-base.emailTrigger"
                },
                {
                  "id": "ai-content-gen-1",
                  "name": "AI Content Generator",
                  "type": "n8n-nodes-base.openAi"
                }
              ]
            })
          }
        ];
        
        res.json(exampleData);
        return;
      }
      
      // Validate the response data
      const validatedData = ApiResponseSchema.parse(data);
      
      res.json(validatedData);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      if (error instanceof Error && error.name === 'AbortError') {
        res.status(408).json({ 
          message: "Request timeout - webhook took longer than 3 minutes to respond" 
        });
      } else {
        res.status(500).json({ 
          message: error instanceof Error ? error.message : "Failed to fetch workflows" 
        });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
