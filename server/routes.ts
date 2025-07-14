import type { Express } from "express";
import { createServer, type Server } from "http";
import { ApiResponseSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // In-memory cache for workflows - CACHE DISABLED FOR TESTING
  let workflowCache: any[] = [];
  let lastFetchTime = 0;
  const CACHE_DURATION = 0; // Cache disabled

  // API endpoint to fetch workflows from external source with pagination
  app.get("/api/workflows", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string || '';
      
      // Always fetch fresh data (cache disabled for testing)
      console.log('Fetching fresh workflow data from external API...');
      
      const now = Date.now();
        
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
        
        const response = await fetch("https://api.yner.io/webhook/get_workflows", {
          signal: controller.signal,
          headers
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('API error:', response.status, response.statusText, errorText);
          
          // Check for JWT expiration
          if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
            return res.status(401).json({ 
              message: 'JWT expired',
              redirect: '/login'
            });
          }
          
          throw new Error(`Failed to fetch workflows: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Update cache with fresh data
        workflowCache = Array.isArray(data) ? data : [];
        lastFetchTime = now;
        console.log(`Fetched ${workflowCache.length} workflows`);
      
      // Filter workflows based on search query
      let filteredWorkflows = workflowCache;
      if (search) {
        const searchLower = search.toLowerCase();
        filteredWorkflows = workflowCache.filter(workflow => {
          const title = workflow.title?.toLowerCase() || '';
          const description = workflow.description?.toLowerCase() || '';
          return title.includes(searchLower) || description.includes(searchLower);
        });
      }
      
      // Calculate pagination
      const totalWorkflows = filteredWorkflows.length;
      const totalPages = Math.ceil(totalWorkflows / limit);
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      
      // Get current page data
      const paginatedWorkflows = filteredWorkflows.slice(startIndex, endIndex);
      
      // Return paginated response
      res.json({
        workflows: paginatedWorkflows,
        pagination: {
          currentPage: page,
          totalPages,
          totalWorkflows,
          limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      });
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

  // API endpoint to verify n8n credentials
  app.get("/api/verify-n8n", async (req, res) => {
    try {
      // Get the Bearer token from the Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      const headers: Record<string, string> = {
        'Accept': 'application/json',
      };
      
      // Add Authorization header if token is provided
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch("https://api.yner.io/webhook/get_n8n_api", {
        method: 'GET',
        headers
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Verify API error:', response.status, response.statusText, errorText);
        
        // Check for JWT expiration
        if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
          return res.status(401).json({ 
            message: 'JWT expired',
            redirect: '/login'
          });
        }
        
        return res.status(response.status).json({ 
          message: `Failed to verify API settings: ${response.status} ${response.statusText}` 
        });
      }
      
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error verifying n8n API:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to verify n8n API" 
      });
    }
  });

  // API endpoint to create workflow in n8n
  app.post("/api/create-workflow", async (req, res) => {
    try {
      const { workflowId } = req.body;
      
      // Get the Bearer token from the Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      console.log('Received create workflow request for ID:', workflowId);
      
      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add Authorization header if token is provided
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      // Send only the workflow ID to the new webhook
      const response = await fetch("https://api.yner.io/webhook/create_workflow1", {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: workflowId
        })
      });
      
      console.log('Create workflow webhook response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Create workflow webhook error:', errorText);
        
        // Check for JWT expiration
        if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
          return res.status(401).json({ 
            message: 'JWT expired',
            redirect: '/login'
          });
        }
        
        return res.status(response.status).json({ 
          message: `Failed to create workflow: ${response.status} ${response.statusText}` 
        });
      }
      
      const data = await response.json();
      console.log('Workflow created successfully via webhook');
      res.json(data);
    } catch (error) {
      console.error("Error creating workflow:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to create workflow" 
      });
    }
  });

  // API endpoint to set n8n API credentials
  app.post("/api/set-n8n-api", async (req, res) => {
    try {
      // Get the Bearer token from the Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add Authorization header if token is provided
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch("https://api.yner.io/webhook/set_n8n_api", {
        method: 'POST',
        headers,
        body: JSON.stringify(req.body)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Set API credentials error:', response.status, response.statusText, errorText);
        
        // Check for JWT expiration
        if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
          return res.status(401).json({ 
            message: 'JWT expired',
            redirect: '/login'
          });
        }
        
        return res.status(response.status).json({ 
          message: `Failed to set API credentials: ${response.status} ${response.statusText}` 
        });
      }
      
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error("Error setting n8n API credentials:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to set API credentials" 
      });
    }
  });

  // API endpoint to track workflow copy actions
  app.post("/api/track-copy", async (req, res) => {
    try {
      const { workflowId } = req.body;
      
      console.log('Received track-copy request for workflow ID:', workflowId);
      
      if (!workflowId) {
        return res.status(400).json({ message: "Workflow ID is required" });
      }

      // Get the Bearer token from the Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      };
      
      // Add Authorization header if token is provided
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      console.log('Sending GET to get_workflows_id webhook with ID:', workflowId);
      
      const response = await fetch(`https://api.yner.io/webhook/get_workflows_id?id=${workflowId}`, {
        method: 'GET',
        headers
      });
      
      console.log('Webhook response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Webhook error response:', errorText);
        
        // Check for JWT expiration
        if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
          return res.status(401).json({ 
            message: 'JWT expired',
            redirect: '/login'
          });
        }
        
        // Don't throw an error for tracking failures - just log them
        console.log('Copy tracking failed, but continuing with normal flow');
        return res.json({ success: false, message: `Webhook failed: ${response.status} ${response.statusText}` });
      }
      
      const result = await response.json();
      console.log('Webhook response data:', result);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error("Error tracking copy:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to track copy" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
