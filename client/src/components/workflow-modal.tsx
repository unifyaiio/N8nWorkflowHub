import { X, Copy, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Workflow, ParsedWorkflow } from "@shared/schema";
import { parseWorkflowData } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import N8nWorkflowViewer from "@/components/workflow-viewer"; // Importa o novo viewer

interface WorkflowModalProps {
  rawWorkflow: Workflow;
  isOpen: boolean;
  onClose: () => void;
  onCopy: (parsedWorkflow: ParsedWorkflow) => void;
}

export default function WorkflowModal({ rawWorkflow, isOpen, onClose, onCopy }: WorkflowModalProps) {
  const { toast } = useToast();
  const parsedData = parseWorkflowData(rawWorkflow);

  if (!isOpen || !parsedData) {
    return null;
  }

  const handleCopyAndClose = () => {
    onCopy(parsedData);
    onClose();
  };

  const handleAddToN8n = async () => {
    try {
      toast({
        title: "Sending to n8n...",
        description: "Adding workflow to your n8n instance",
      });

      const token = localStorage.getItem('auth_token');
      const response = await fetch('https://api.yner.io/webhook/07c427f2-332d-467c-8da0-c5201187303a', {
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
        toast({
          title: "Success!",
          description: "Workflow successfully added to n8n",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to add workflow to n8n",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error while adding workflow to n8n",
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
          <div className="flex justify-between items-center">
            <DialogTitle className="text-xl font-bold text-gray-100">{parsedData.name}</DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-grow overflow-hidden p-6">
          <N8nWorkflowViewer parsedWorkflow={parsedData} />
        </div>

        <DialogFooter className="px-6 py-4 border-t border-gray-700 flex-shrink-0">
            <Button variant="outline" onClick={onClose} className="bg-gray-600 hover:bg-gray-500 text-white border-gray-500">Cancel</Button>
            <Button onClick={handleAddToN8n} className="bg-green-600 hover:bg-green-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add to n8n
            </Button>
            <Button onClick={handleCopyAndClose} className="bg-[#FF9900] hover:bg-orange-600 text-white">
              <Copy className="h-4 w-4 mr-2" />
              Copy Workflow JSON
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}