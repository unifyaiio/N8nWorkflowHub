import React from 'react';
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";

function SimpleApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <div style={{ padding: '20px' }}>
        <h1>Simple App Test</h1>
        <p>Testing basic app structure...</p>
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}

export default SimpleApp;