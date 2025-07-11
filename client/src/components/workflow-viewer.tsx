// ARQUIVO: src/components/workflow-viewer.tsx

import React, { useRef, useEffect, useState } from 'react';
import { ParsedWorkflow } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

interface N8nWorkflowViewerProps {
  parsedWorkflow: ParsedWorkflow | null;
  fullWorkflowData?: any;
}

// Este é o nosso componente React que vai "embrulhar" o web component <n8n-demo>
const N8nWorkflowViewer: React.FC<N8nWorkflowViewerProps> = ({ parsedWorkflow, fullWorkflowData }) => {
  const ref = useRef<any>(null); // Usamos 'any' para o ref do web component

  // Este useEffect garante que o atributo 'workflow' seja atualizado
  // sempre que um novo workflow for selecionado no modal.
  useEffect(() => {
    if (ref.current) {
      // Prefer full workflow data from webhook if available
      if (fullWorkflowData) {
        ref.current.workflow = JSON.stringify(fullWorkflowData);
      } else if (parsedWorkflow) {
        // Fallback to parsed workflow
        try {
          const workflowJson = JSON.parse(parsedWorkflow.workflowJsonString);
          ref.current.workflow = JSON.stringify(workflowJson);
        } catch (error) {
          console.error("Error parsing workflow JSON for viewer:", error);
          ref.current.workflow = parsedWorkflow.workflowJsonString;
        }
      }
    }
  }, [parsedWorkflow, fullWorkflowData]);

  if (!parsedWorkflow) {
    return <div className="text-white">Loading workflow...</div>;
  }

  // Add error handling for the workflow display
  const [viewerError, setViewerError] = React.useState<string | null>(null);

  // Add a timeout to detect if the component fails to load
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (ref.current && !ref.current.shadowRoot) {
        setViewerError("Could not load workflow preview. You can still view the code and paste it into n8n");
      }
    }, 3000);

    return () => clearTimeout(timeout);
  }, []);

  // Show fallback with JSON code view if iframe fails
  const [showJsonFallback, setShowJsonFallback] = useState(false);

  if (viewerError || showJsonFallback) {
    return (
      <div className="w-full h-96 bg-white rounded-lg border">
        <div className="p-4 border-b bg-gray-50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-700">Workflow Code</h3>
              <p className="text-sm text-gray-600">{viewerError}</p>
            </div>
            <Button 
              onClick={() => setShowJsonFallback(!showJsonFallback)}
              variant="outline"
              size="sm"
            >
              {showJsonFallback ? 'Try Preview' : 'Show Code'}
            </Button>
          </div>
        </div>
        <ScrollArea className="h-80 p-4">
          <pre className="text-sm text-gray-800 whitespace-pre-wrap">
            {fullWorkflowData ? 
              JSON.stringify(fullWorkflowData, null, 2) : 
              JSON.stringify(JSON.parse(parsedWorkflow.workflowJsonString), null, 2)
            }
          </pre>
        </ScrollArea>
      </div>
    );
  }

  // Renderizamos a tag customizada <n8n-demo>
  // Passamos os atributos como o n8n.io faz.
  return (
    <div className="w-full h-96 bg-white rounded-lg border overflow-hidden">
      <div className="p-3 border-b bg-gray-50 flex justify-between items-center">
        <h3 className="text-sm font-semibold text-gray-700">Workflow Preview</h3>
        <Button 
          onClick={() => setShowJsonFallback(true)}
          variant="outline"
          size="sm"
        >
          Show Code
        </Button>
      </div>
      <div className="h-80">
        <n8n-demo
          ref={ref}
          class="w-full h-full bg-white"
          collapseformobile="false"
          clicktointeract="true"
          hidecanvaserrors="true"
          disableinteractivity="false"
          theme="light"
        ></n8n-demo>
      </div>
    </div>
  );
};

export default N8nWorkflowViewer;