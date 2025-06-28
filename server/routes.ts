import type { Express } from "express";
import { createServer, type Server } from "http";
import { ApiResponseSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // In-memory cache for workflows
  let workflowCache: any[] = [];
  let lastFetchTime = 0;
  const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  // New optimized endpoint for infinite scroll pagination
  app.get("/api/get_workflows_paginated", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 21;
      
      // Check if we need to refresh cache
      const now = Date.now();
      const shouldRefreshCache = !workflowCache.length || (now - lastFetchTime > CACHE_DURATION);
      
      if (shouldRefreshCache) {
        console.log('Fetching fresh workflow data from external API...');
        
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
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const rawData = await response.json();
        const validationResult = ApiResponseSchema.safeParse(rawData);
        
        if (!validationResult.success) {
          throw new Error(`Invalid data format: ${validationResult.error.message}`);
        }
        
        workflowCache = validationResult.data;
        lastFetchTime = now;
        console.log(`Cached ${workflowCache.length} workflows`);
      } else {
        console.log('Using cached workflow data');
      }
      
      // Calculate pagination
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const workflows = workflowCache.slice(startIndex, endIndex);
      
      const totalWorkflows = workflowCache.length;
      const totalPages = Math.ceil(totalWorkflows / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;
      
      const response = {
        workflows,
        pagination: {
          currentPage: page,
          totalPages,
          totalWorkflows,
          limit,
          hasNextPage,
          hasPrevPage
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error('Error fetching workflows:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        workflows: [],
        pagination: {
          currentPage: 1,
          totalPages: 0,
          totalWorkflows: 0,
          limit: 21,
          hasNextPage: false,
          hasPrevPage: false
        }
      });
    }
  });

  // Keep the old endpoint for backward compatibility
  app.get("/api/workflows", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string || '';
      
      // Check if we need to refresh cache
      const now = Date.now();
      const shouldRefreshCache = !workflowCache.length || (now - lastFetchTime > CACHE_DURATION);
      
      if (shouldRefreshCache) {
        console.log('Fetching fresh workflow data from external API...');
        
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
          throw new Error(`Failed to fetch workflows: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Update cache with fresh data
        workflowCache = Array.isArray(data) ? data : [];
        lastFetchTime = now;
        console.log(`Cached ${workflowCache.length} workflows`);
      } else {
        console.log('Using cached workflow data');
      }
      
      // Filter workflows based on search query
      let filteredWorkflows = workflowCache;
      if (search) {
        const searchLower = search.toLowerCase();
        filteredWorkflows = workflowCache.filter(workflow => {
          const title = workflow.TITLE?.toLowerCase() || '';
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
      
      const response = await fetch("https://api.yner.io/webhook/create_workflow", {
        method: 'POST',
        headers,
        body: JSON.stringify(req.body)
      });
      
      if (!response.ok) {
        return res.status(response.status).json({ 
          message: `Failed to create workflow: ${response.status} ${response.statusText}` 
        });
      }
      
      const data = await response.json();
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

  const httpServer = createServer(app);
  return httpServer;
}
