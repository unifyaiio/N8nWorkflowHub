// ARQUIVO: src/n8n-demo.d.ts

declare namespace JSX {
  interface IntrinsicElements {
    'n8n-demo': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
      workflow?: string;
      class?: string;
      collapseformobile?: string;
      clicktointeract?: string;
      hidecanvaserrors?: string;
      disableinteractivity?: string;
      theme?: 'light' | 'dark';
    };
  }
}