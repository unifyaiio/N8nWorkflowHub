import React, { useEffect, useRef } from 'react';

// A interface define que este componente espera receber o JSON puro do workflow.
interface WorkflowViewerProps {
  workflowJson: object;
}

const WorkflowViewer: React.FC<WorkflowViewerProps> = ({ workflowJson }) => {
  // Usamos um 'ref' para ter uma referência direta ao elemento iframe no DOM.
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // O 'useEffect' executa a lógica de comunicação sempre que o JSON do workflow mudar.
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const targetOrigin = 'https://n8n-preview-service.internal.n8n.cloud';

    // A função 'sendMessage' envia os dados para o iframe.
    const sendMessage = () => {
      // Garantimos que o contentWindow exista antes de enviar a mensagem.
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage(workflowJson, targetOrigin);
      }
    };

    // A mensagem só pode ser enviada DEPOIS que o iframe terminar de carregar sua própria página.
    // Por isso, atrelamos nossa função ao evento 'onload'.
    iframe.addEventListener('load', sendMessage);

    // Se o iframe já estiver carregado (caso de re-renderizações rápidas), enviamos a mensagem.
    if (document.readyState === 'complete') {
      sendMessage();
    }

    // Função de limpeza: remove o event listener quando o componente for desmontado.
    return () => {
      iframe.removeEventListener('load', sendMessage);
    };
  }, [workflowJson]); // A dependência garante que o efeito rode novamente se um novo workflow for selecionado.

  return (
    <iframe
      ref={iframeRef}
      id="int_iframe"
      className="embedded_workflow_iframe"
      src="https://n8n-preview-service.internal.n8n.cloud/workflows/demo?theme=dark" // Usando o tema escuro para combinar com o modal
      allow="clipboard-write"
      style={{
        width: '100%',
        height: '500px', // Altura inicial, pode ser ajustada via CSS
        border: '1px solid var(--n8n-border)',
        borderRadius: '8px',
        backgroundColor: '#1C1C1F' // Cor de fundo enquanto carrega
      }}
      title="Workflow Viewer"
    ></iframe>
  );
};

export default WorkflowViewer;