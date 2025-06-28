import { useState, useRef, useCallback } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, Loader2, AlertCircle, RefreshCw, Workflow, LogOut, Key, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Workflow as WorkflowType, PaginatedWorkflowResponse, ParsedWorkflow } from "@shared/schema";
import { parseWorkflowData, cleanTitle, copyToClipboard, getWorkflowJson } from "@/lib/api";
import WorkflowCard from "@/components/workflow-card";
import WorkflowModal from "@/components/workflow-modal";
import ApiKeyModal from "@/components/api-key-modal";
import { useAuth } from "@/contexts/AuthContext";

// Function to fetch paginated workflows
const fetchWorkflows = async (context: { pageParam: number }): Promise<PaginatedWorkflowResponse> => {
  const { pageParam = 1 } = context;
  const token = localStorage.getItem('authToken');
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const res = await fetch(`/api/get_workflows_paginated`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      page: pageParam,
      limit: 21
    })
  });
  
  if (!res.ok) {
    throw new Error('Network response was not ok');
  }
  return res.json();
};

export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowType | null>(null);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const { toast } = useToast();
  const { logout } = useAuth();

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    status,
    refetch
  } = useInfiniteQuery({
    queryKey: ['workflows-infinite'],
    queryFn: fetchWorkflows,
    initialPageParam: 1,
    getNextPageParam: (lastPage: PaginatedWorkflowResponse) => {
      if (lastPage.pagination.hasNextPage) {
        return lastPage.pagination.currentPage + 1;
      }
      return undefined;
    },
  });

  // Intersection Observer for infinite scroll
  const observer = useRef<IntersectionObserver>();
  const lastWorkflowElementRef = useCallback((node: HTMLDivElement | null) => {
    if (isFetchingNextPage) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });
    
    if (node) observer.current.observe(node);
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);

  // Flatten all pages into single array
  const workflows = data?.pages?.flatMap(page => page.workflows) ?? [];
  const totalWorkflows = data?.pages?.[0]?.pagination?.totalWorkflows ?? 0;

  // Client-side filtering for search
  const filteredWorkflows = workflows.filter(wf => 
    cleanTitle(wf.TITLE).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyWorkflow = async (workflow: WorkflowType) => {
    const parsedWorkflow = parseWorkflowData(workflow);
    if (!parsedWorkflow) {
      toast({
        title: "Copy Failed",
        description: "Failed to parse workflow data",
        variant: "destructive",
      });
      return;
    }

    const success = await copyToClipboard(getWorkflowJson(parsedWorkflow));
    toast({
      title: success ? "Copied!" : "Copy Failed",
      description: success ? "Workflow copied to clipboard" : "Failed to copy workflow",
      variant: success ? "default" : "destructive",
    });
  };

  const handleCopyParsedWorkflow = async (parsedWorkflow: ParsedWorkflow) => {
    const success = await copyToClipboard(getWorkflowJson(parsedWorkflow));
    toast({
      title: success ? "Copied!" : "Copy Failed",
      description: success ? "Workflow JSON copied to clipboard" : "Failed to copy workflow",
      variant: success ? "default" : "destructive",
    });
  };

  const LoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-white rounded-lg shadow-sm border p-6 space-y-4">
          <div className="h-4 bg-gray-200 rounded animate-pulse" />
          <div className="h-3 bg-gray-200 rounded animate-pulse w-2/3" />
          <div className="h-8 bg-gray-200 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );

  const ErrorState = ({ refetch, error }: { refetch: () => void; error: Error | null }) => (
    <div className="text-center py-16">
      <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
      <h3 className="mt-2 text-lg font-medium" style={{ color: "var(--n8n-text)" }}>
        Failed to load workflows
      </h3>
      <p className="mt-1 text-sm text-gray-400">{error?.message}</p>
      <div className="mt-6">
        <Button onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" /> Try Again
        </Button>
      </div>
    </div>
  );

  return (
    <div style={{ backgroundColor: "var(--n8n-bg)", minHeight: "100vh" }}>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b"
              style={{ 
                backgroundColor: "var(--n8n-surface)", 
                borderColor: "var(--n8n-border)" 
              }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Title */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                   style={{ backgroundColor: "var(--n8n-orange)" }}>
                <Workflow className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold" style={{ color: "var(--n8n-text)" }}>
                  n8n Workflows
                </h1>
                <p className="text-sm text-gray-500">Manage your automation workflows</p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search workflows by title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-200 focus:ring-1 focus:border-transparent"
                  style={{
                    borderColor: "var(--n8n-border)",
                    '--tw-ring-color': "var(--n8n-orange)",
                  } as any}
                />
              </div>
            </div>

            {/* Stats and Actions */}
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--n8n-purple)" }}></div>
                <span>{totalWorkflows}</span>
                <span>workflows</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsApiKeyModalOpen(true)}
                className="flex items-center space-x-1"
                style={{ borderColor: "var(--n8n-border)" }}
              >
                <Key className="h-4 w-4" />
                <span>API Key</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="flex items-center space-x-1"
                style={{ borderColor: "var(--n8n-border)" }}
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {status === 'pending' ? (
          <LoadingSkeleton />
        ) : status === 'error' ? (
          <ErrorState refetch={refetch} error={error} />
        ) : filteredWorkflows.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
              <Workflow className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--n8n-text)" }}>
              No Workflows Found
            </h3>
            <p className="text-gray-500">
              {searchTerm ? `No workflows found for "${searchTerm}"` : "No workflows available in your collection."}
            </p>
          </div>
        ) : (
          <>
            {/* Search Results Info */}
            {searchTerm && (
              <div className="mb-6 text-sm text-gray-600">
                <span>Showing {filteredWorkflows.length} results for "{searchTerm}"</span>
              </div>
            )}

            {/* Workflows Grid with Infinite Scroll */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWorkflows.map((workflow: WorkflowType, index: number) => {
                // If it's the last element, attach the observer ref
                if (filteredWorkflows.length === index + 1) {
                  return (
                    <div ref={lastWorkflowElementRef} key={`${workflow.TITLE}-${index}`}>
                      <WorkflowCard
                        workflow={workflow}
                        onCopy={() => handleCopyWorkflow(workflow)}
                        onViewDetails={() => setSelectedWorkflow(workflow)}
                        index={index}
                      />
                    </div>
                  );
                }
                return (
                  <WorkflowCard
                    key={`${workflow.TITLE}-${index}`}
                    workflow={workflow}
                    onCopy={() => handleCopyWorkflow(workflow)}
                    onViewDetails={() => setSelectedWorkflow(workflow)}
                    index={index}
                  />
                );
              })}
            </div>

            {/* Loading indicator for infinite scroll */}
            {isFetchingNextPage && (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="text-gray-500">Loading more workflows...</span>
              </div>
            )}

            {/* End of results indicator */}
            {!hasNextPage && workflows.length > 0 && !isFetching && (
              <div className="text-center py-8">
                <p className="text-gray-500">You've reached the end of the workflow gallery.</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {selectedWorkflow && (
        <WorkflowModal
          rawWorkflow={selectedWorkflow}
          isOpen={!!selectedWorkflow}
          onClose={() => setSelectedWorkflow(null)}
          onCopy={handleCopyParsedWorkflow}
        />
      )}

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
    </div>
  );
}