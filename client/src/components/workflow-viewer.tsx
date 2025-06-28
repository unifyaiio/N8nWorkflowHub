// ARQUIVO: src/components/workflow-viewer.tsx

import React, { useRef, useEffect } from 'react';
import { ParsedWorkflow } from '@shared/schema'; // Importe seu tipo ParsedWorkflow

interface N8nWorkflowViewerProps {
  parsedWorkflow: ParsedWorkflow | null;
}

// Este é o nosso componente React que vai "embrulhar" o web component <n8n-demo>
const N8nWorkflowViewer: React.FC<N8nWorkflowViewerProps> = ({ parsedWorkflow }) => {
  const ref = useRef<any>(null); // Usamos 'any' para o ref do web component

  // Este useEffect garante que o atributo 'workflow' seja atualizado
  // sempre que um novo workflow for selecionado no modal.
  useEffect(() => {
    if (ref.current && parsedWorkflow) {
      // Web components recebem dados complexos como atributos stringificados.
      ref.current.workflow = JSON.stringify(parsedWorkflow.innerJson);
    }
  }, [parsedWorkflow]);

  if (!parsedWorkflow) {
    return <div className="text-white">Loading workflow...</div>;
  }

  // Renderizamos a tag customizada <n8n-demo>
  // Passamos os atributos como o n8n.io faz.
  return (
    <n8n-demo
      ref={ref}
      class="bg-white" // Classe para garantir o fundo branco como no site oficial
      collapseformobile="false"
      clicktointeract="true"
      hidecanvaserrors="true"
      disableinteractivity="false"
      theme="light" // Você pode mudar para "dark" se preferir
    ></n8n-demo>
  );
};

export default N8nWorkflowViewer;