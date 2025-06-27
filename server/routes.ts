import type { Express } from "express";
import { createServer, type Server } from "http";
import { workflowResponseSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // API endpoint to fetch workflows from external source
  app.get("/api/workflows", async (req, res) => {
    try {
      const response = await fetch("https://api.yner.io/webhook/07c427f2-332d-467c-8da0-c5201187303a");
      
      if (!response.ok) {
        throw new Error(`Failed to fetch workflows: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Validate the response data
      const validatedData = workflowResponseSchema.parse(data);
      
      res.json(validatedData);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch workflows" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
