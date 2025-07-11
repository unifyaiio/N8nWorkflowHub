import { useEffect, useRef } from "react";
import { X, Copy, Plus, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Workflow, ParsedWorkflow } from "@shared/schema";
import { parseWorkflowData } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/contexts/PlanContext";
import { handleAuthError, performLogout } from "@/lib/authUtils";
import N8nWorkflowViewer from "@/components/workflow-viewer"; // Importa o novo viewer

interface WorkflowModalProps {
  rawWorkflow: Workflow;
  isOpen: boolean;
  onClose: () => void;
  onCopy: (parsedWorkflow: ParsedWorkflow) => void;
}

export default function WorkflowModal({ rawWorkflow, isOpen, onClose, onCopy }: WorkflowModalProps) {
  const { toast } = useToast();
  const { plan, usageCount, canViewWorkflow, incrementUsage } = usePlan();
  const parsedData = parseWorkflowData(rawWorkflow);
  const hasIncrementedRef = useRef(false);

  // Reset ref when modal closes
  useEffect(() => {
    if (!isOpen) {
      hasIncrementedRef.current = false;
    }
  }, [isOpen]);

  if (!isOpen || !parsedData) {
    return null;
  }

  // Check if user has reached limit (only for free users)
  const hasReachedLimit = plan?.plan === 'free' && !canViewWorkflow;

  const sendUpdateLimitEvent = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('https://api.yner.io/webhook/ipdate_limit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast({
            title: "Session Expired",
            description: "Your session has expired. Please login again.",
            variant: "destructive",
          });
          logout();
          window.location.href = '/';
          return;
        }
        throw new Error(`Failed to update limit: ${response.status}`);
      }
      
      // Update local counter and refresh plan data
      incrementUsage();
    } catch (error) {
      console.error('Failed to update limit:', error);
      // Verificar se é erro de autenticação
      if (handleAuthError(error, logout)) {
        return;
      }
    }
  };

  const handleCopyAndClose = async () => {
    // Check if user can perform action
    if (plan?.plan === 'free' && !canViewWorkflow) {
      toast({
        title: "Limit Reached",
        description: "You have reached your free plan limit of 10 deploys.",
        variant: "destructive",
      });
      return;
    }

    // Send update limit event for free users
    if (plan?.plan === 'free') {
      await sendUpdateLimitEvent();
    }
    
    onCopy(parsedData);
    onClose();
  };

  const handleAddToN8n = async () => {
    try {
      // Check if user can perform action
      if (plan?.plan === 'free' && !canViewWorkflow) {
        toast({
          title: "Limit Reached",
          description: "You have reached your free plan limit of 10 deploys.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Verifying API settings...",
        description: "Checking n8n credentials",
      });

      const token = localStorage.getItem('auth_token');
      
      // First, verify API settings
      const verifyResponse = await fetch('/api/verify-n8n', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!verifyResponse.ok) {
        if (verifyResponse.status === 401 || verifyResponse.status === 403) {
          toast({
            title: "Session Expired",
            description: "Your session has expired. Please login again.",
            variant: "destructive",
          });
          performLogout();
          return;
        }
        throw new Error('Failed to verify API settings. Please configure your n8n credentials first.');
      }

      const apiData = await verifyResponse.json();
      
      // Check if we have valid API data
      if (!Array.isArray(apiData) || apiData.length === 0 || !apiData[0].n8n_base_url || !apiData[0].n8n_api_key) {
        throw new Error('No valid n8n credentials found. Please add your API key first.');
      }

      toast({
        title: "Sending to n8n...",
        description: "Adding workflow to your n8n instance",
      });

      // Now send the workflow
      const response = await fetch('/api/create-workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: parsedData.name,
          workflow: JSON.parse(parsedData.workflowJsonString)
        })
      });

      if (response.ok) {
        // Send update limit event for free users after successful deploy
        if (plan?.plan === 'free') {
          await sendUpdateLimitEvent();
        }
        
        toast({
          title: "Success!",
          description: "Workflow successfully added to n8n",
        });
      } else {
        if (response.status === 401 || response.status === 403) {
          toast({
            title: "Session Expired",
            description: "Your session has expired. Please login again.",
            variant: "destructive",
          });
          performLogout();
          return;
        }
        throw new Error(`Failed to add workflow: ${response.status}`);
      }
    } catch (error) {
      // Verificar se é erro de autenticação
      if (handleAuthError(error)) {
        return;
      }
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add workflow to n8n",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="max-w-6xl w-[90vw] h-[90vh] flex flex-col p-0 bg-[#2a2a31] border-gray-700 rounded-lg"
      >
        <DialogHeader className="px-6 py-4 border-b border-gray-700 flex-shrink-0">
          <DialogTitle className="text-xl font-bold text-gray-100">{parsedData.name}</DialogTitle>
        </DialogHeader>

        <div className="flex-grow overflow-hidden p-6 flex flex-col">
          <div className="h-[60%] mb-2 relative">
            <N8nWorkflowViewer parsedWorkflow={parsedData} />
            {hasReachedLimit && (
              <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center rounded-lg">
                <div className="text-center p-8 bg-gray-800 rounded-lg border border-gray-600">
                  <Lock className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-100 mb-2">Interaction Disabled</h3>
                  <p className="text-gray-300 mb-3 text-sm">
                    You have reached your free plan limit of {plan?.limit} workflow deploys.
                  </p>
                  <p className="text-gray-400 text-xs">
                    Usage: {usageCount}/{plan?.limit}
                  </p>
                  <Badge variant="outline" className="mt-3 text-orange-400 border-orange-400 text-xs">
                    Free Plan
                  </Badge>
                </div>
              </div>
            )}
          </div>
          
          {/* Description Section */}
          <div className="border-t border-gray-700 pt-2 flex-grow min-h-0 flex flex-col">
            <h3 className="text-lg font-semibold text-gray-100 mb-2 flex-shrink-0">Description</h3>
            <ScrollArea className="flex-grow">
              <div className="text-gray-300 text-sm whitespace-pre-wrap pr-4 leading-relaxed">
                {parsedData.description}
              </div>
            </ScrollArea>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-gray-700 flex-shrink-0">
            <Button variant="outline" onClick={onClose} className="bg-gray-600 hover:bg-gray-500 text-white border-gray-500">Cancel</Button>
            <Button 
              onClick={handleAddToN8n} 
              disabled={hasReachedLimit}
              className={`${hasReachedLimit ? 'bg-gray-500 cursor-not-allowed opacity-50' : 'bg-green-600 hover:bg-green-700'} text-white`}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add to n8n
            </Button>
            <Button 
              onClick={handleCopyAndClose} 
              disabled={hasReachedLimit}
              className={`${hasReachedLimit ? 'bg-gray-500 cursor-not-allowed opacity-50' : 'bg-[#FF9900] hover:bg-orange-600'} text-white`}
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy Workflow JSON
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}