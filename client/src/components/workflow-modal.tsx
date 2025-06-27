import { X, Copy } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Workflow } from "@shared/schema";
import { parseWorkflowData, cleanTitle, cleanDescription, getWorkflowJson } from "@/lib/api";
import WorkflowViewer from "@/components/workflow-viewer";

interface WorkflowModalProps {
  workflow: Workflow;
  isOpen: boolean;
  onClose: () => void;
  onCopy: () => void;
}

export default function WorkflowModal({ workflow, isOpen, onClose, onCopy }: WorkflowModalProps) {
  const parsedWorkflow = parseWorkflowData(workflow);

  const handleCopyAndClose = () => {
    onCopy();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0" style={{ backgroundColor: "var(--n8n-surface)" }}>
        {/* Modal Header */}
        <DialogHeader className="px-6 py-4 border-b" style={{ borderColor: "var(--n8n-border)" }}>
          <div className="flex justify-between items-start">
            <div>
              <DialogTitle className="text-xl font-bold" style={{ color: "var(--n8n-text)" }}>
                {cleanTitle(workflow.TITLE)}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-1">
                Click copy to get the workflow JSON code
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        {/* Modal Content */}
        <ScrollArea className="max-h-[calc(90vh-180px)]">
          <div className="p-6 space-y-6">
            {/* Description */}
            <div>
              <h3 className="text-lg font-semibold mb-3" style={{ color: "var(--n8n-text)" }}>
                Description
              </h3>
              <p className="text-gray-600">
                {cleanDescription(workflow.description)}
              </p>
            </div>
            
            {/* Workflow Details */}
            <div>
              <h3 className="text-lg font-semibold mb-3" style={{ color: "var(--n8n-text)" }}>
                Workflow Details
              </h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                {parsedWorkflow?.id && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-600">ID:</span>
                    <span className="text-sm text-gray-800 font-mono">{parsedWorkflow.id}</span>
                  </div>
                )}
                {parsedWorkflow?.name && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-600">Name:</span>
                    <span className="text-sm text-gray-800">{parsedWorkflow.name}</span>
                  </div>
                )}
                {parsedWorkflow?.tags && parsedWorkflow.tags.length > 0 && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm font-medium text-gray-600">Tags:</span>
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {parsedWorkflow.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary" className="n8n-tag text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {parsedWorkflow?.nodes && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-600">Nodes:</span>
                    <span className="text-sm text-gray-800">{parsedWorkflow.nodes.length}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Workflow Preview */}
            <div>
              <h3 className="text-lg font-semibold mb-3" style={{ color: "var(--n8n-text)" }}>
                Workflow Preview
              </h3>
              <WorkflowViewer workflowJson={(() => {
                try {
                  return JSON.parse(getWorkflowJson(workflow));
                } catch (error) {
                  console.error("Failed to parse workflow JSON:", error);
                  return { id: "error", name: "Invalid Workflow", nodes: [] };
                }
              })()} />
            </div>
          </div>
        </ScrollArea>

        {/* Modal Footer */}
        <DialogFooter className="px-6 py-4 border-t" style={{ borderColor: "var(--n8n-border)" }}>
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="px-4 py-2"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCopyAndClose}
              className="n8n-button-primary flex items-center space-x-2"
              style={{ backgroundColor: "var(--n8n-orange)" }}
            >
              <Copy className="h-4 w-4" />
              <span>Copy Workflow JSON</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
