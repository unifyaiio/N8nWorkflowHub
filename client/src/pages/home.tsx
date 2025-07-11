import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2, AlertCircle, RefreshCw, Workflow, LogOut, Key, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlan } from "@/contexts/PlanContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Workflow as WorkflowType, PaginatedWorkflowResponse } from "@shared/schema";
import WorkflowCard from "@/components/workflow-card";
import WorkflowModal from "@/components/workflow-modal";
import ApiKeyModal from "@/components/api-key-modal";
import { parseWorkflowData, getWorkflowJson, cleanTitle } from "@/lib/api";

export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowType | null>(null);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const { toast } = useToast();
  const { logout } = useAuth();
  const { plan, usageCount, isLoading: planLoading } = usePlan();

  const {
    data: workflowResponse,
    isLoading,
    error,
    refetch,
  } = useQuery<PaginatedWorkflowResponse>({
    queryKey: ["/api/workflows", currentPage, searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "20",
        search: searchTerm,
      });
      const response = await fetch(`/api/workflows?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
          return;
        }
        throw new Error('Failed to fetch workflows');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle search with debouncing
  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1); // Reset to first page when searching
  }, []);

  const workflows = workflowResponse?.workflows || [];
  const pagination = workflowResponse?.pagination;

  const handleCopyWorkflow = async (workflow: WorkflowType) => {
    // Track copy action with workflow ID and get full workflow JSON
    const fullWorkflowJson = await trackCopyAction(workflow.id);
    
    if (fullWorkflowJson) {
      // Use the full workflow JSON from the webhook
      const success = await import("@/lib/api").then(api => api.copyToClipboard(JSON.stringify(fullWorkflowJson, null, 2)));
      
      if (success) {
        toast({
          title: "Full Workflow Copied!",
          description: "Complete n8n workflow JSON copied to clipboard",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to copy workflow JSON",
          variant: "destructive",
        });
      }
    } else {
      // Fallback to original behavior
      const parsedWorkflow = parseWorkflowData(workflow);
      if (!parsedWorkflow) {
        toast({
          title: "Error",
          description: "Failed to parse workflow data",
          variant: "destructive",
        });
        return;
      }
      
      const cleanJson = getWorkflowJson(parsedWorkflow);
      const success = await import("@/lib/api").then(api => api.copyToClipboard(cleanJson));
      
      if (success) {
        toast({
          title: "Success!",
          description: "Workflow code copied to clipboard",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to copy workflow code",
          variant: "destructive",
        });
      }
    }
  };

  const trackCopyAction = async (workflowId: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/track-copy', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ workflowId }),
      });
      
      console.log('Copy tracking sent for workflow ID:', workflowId);
      
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data && result.data.length > 0) {
          // Return the full workflow JSON from the webhook
          return result.data[0].payload;
        }
      }
      
      return null;
    } catch (error) {
      console.error('Failed to track copy:', error);
      return null;
    }
  };

  const handleCopyParsedWorkflow = async (parsedWorkflow: any) => {
    // Track copy action with workflow ID
    await trackCopyAction(parsedWorkflow.id);
    
    const success = await import("@/lib/api").then(api => api.copyToClipboard(parsedWorkflow.workflowJsonString));
    
    if (success) {
      toast({
        title: "Success!",
        description: "Workflow code copied to clipboard",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to copy workflow code",
        variant: "destructive",
      });
    }
  };

  const LoadingState = () => (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 animate-pulse-scale"
           style={{ backgroundColor: "var(--n8n-orange)" }}>
        <Loader2 className="h-8 w-8 text-white animate-spin" />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--n8n-text)" }}>
        Loading Workflows
      </h3>
      <p className="text-gray-500">Fetching your automation workflows...</p>
      <p className="text-sm text-gray-400 mt-2">This may take up to 3 minutes due to large dataset</p>
    </div>
  );

  const ErrorState = () => (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
           style={{ backgroundColor: "var(--n8n-error)", color: "white" }}>
        <AlertCircle className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--n8n-text)" }}>
        Failed to Load Workflows
      </h3>
      <p className="text-gray-500 mb-4">
        There was an error fetching your workflows. Please try again.
      </p>
      <Button 
        onClick={() => refetch()}
        className="n8n-button-primary"
        style={{ backgroundColor: "var(--n8n-orange)" }}
      >
        <RefreshCw className="h-4 w-4 mr-2" />
        Retry
      </Button>
    </div>
  );

  const EmptyState = () => (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
        <Search className="h-8 w-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--n8n-text)" }}>
        No Workflows Found
      </h3>
      <p className="text-gray-500">Try adjusting your search terms.</p>
    </div>
  );

  const LoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <Card key={index} className="n8n-card">
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-16" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-14" />
              </div>
              <Skeleton className="h-16 w-full" />
              <div className="flex items-center justify-between pt-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-20" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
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
                  onChange={(e) => handleSearch(e.target.value)}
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
                <span>{pagination?.totalWorkflows || 0}</span>
                <span>workflows</span>
              </div>
              
              {/* Plan Usage Counter */}
              {plan && (
                <div className="flex items-center space-x-2">
                  <Badge 
                    variant="outline" 
                    className={`text-xs px-2 py-1 ${
                      plan.plan === 'free' 
                        ? 'bg-orange-50 text-orange-600 border-orange-200'
                        : 'bg-green-50 text-green-600 border-green-200'
                    }`}
                  >
                    {plan.plan === 'free' 
                      ? `${usageCount}/${plan.limit} deploys`
                      : `${plan.plan} • unlimited`
                    }
                  </Badge>
                </div>
              )}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsApiKeyModalOpen(true)}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 border-gray-300 hover:border-gray-400"
              >
                <Key className="h-4 w-4" />
                <span>Add API Key</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 border-gray-300 hover:border-gray-400"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState />
        ) : workflows.length === 0 ? (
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
            {/* Pagination Info */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>Showing</span>
                <span className="font-semibold" style={{ color: "var(--n8n-text)" }}>
                  {((pagination?.currentPage || 1) - 1) * (pagination?.limit || 20) + 1}
                </span>
                <span>to</span>
                <span className="font-semibold" style={{ color: "var(--n8n-text)" }}>
                  {Math.min((pagination?.currentPage || 1) * (pagination?.limit || 20), pagination?.totalWorkflows || 0)}
                </span>
                <span>of</span>
                <span className="font-semibold" style={{ color: "var(--n8n-text)" }}>
                  {pagination?.totalWorkflows || 0}
                </span>
                <span>workflows</span>
              </div>
            </div>

            {/* Workflows Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workflows.map((workflow: WorkflowType, index: number) => (
                <WorkflowCard
                  key={`${workflow.TITLE}-${index}`}
                  workflow={workflow}
                  onCopy={() => handleCopyWorkflow(workflow)}
                  onViewDetails={() => setSelectedWorkflow(workflow)}
                  index={index}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage || isLoading}
                    className="flex items-center space-x-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </Button>
                  
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      const page = i + 1;
                      const isCurrentPage = page === pagination.currentPage;
                      return (
                        <Button
                          key={page}
                          variant={isCurrentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          disabled={isLoading}
                          className={isCurrentPage ? "bg-orange-500 hover:bg-orange-600" : ""}
                        >
                          {page}
                        </Button>
                      );
                    })}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage || isLoading}
                    className="flex items-center space-x-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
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
