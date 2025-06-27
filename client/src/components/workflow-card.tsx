import { Clock, Code, Copy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Workflow } from "@shared/schema";
import { parseWorkflowData, cleanTitle, cleanDescription } from "@/lib/api";

interface WorkflowCardProps {
  workflow: Workflow;
  onCopy: () => void;
  onViewDetails: () => void;
  index: number;
}

export default function WorkflowCard({ workflow, onCopy, onViewDetails, index }: WorkflowCardProps) {
  const parsedWorkflow = parseWorkflowData(workflow);
  const tags = parsedWorkflow?.tags || [];

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy();
  };

  return (
    <Card 
      className="n8n-card hover:shadow-lg transition-all duration-300 cursor-pointer animate-slide-up"
      onClick={onViewDetails}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      <CardContent className="p-6">
        {/* Card Header */}
        <div className="border-b pb-4 mb-4" style={{ borderColor: "var(--n8n-border)" }}>
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-lg font-semibold line-clamp-2 flex-1 pr-3"
                style={{ color: "var(--n8n-text)" }}>
              {cleanTitle(workflow.TITLE)}
            </h3>
            <div className="flex items-center space-x-2 flex-shrink-0">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--n8n-success)" }}></div>
              <span className="text-xs text-gray-500">Active</span>
            </div>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {tags.slice(0, 3).map((tag, tagIndex) => (
                <Badge key={tagIndex} variant="secondary" className="n8n-tag text-xs">
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <span className="text-xs text-gray-500">+{tags.length - 3} more</span>
              )}
            </div>
          )}

          {/* Description */}
          <p className="text-gray-600 text-sm line-clamp-3">
            {cleanDescription(workflow.description)}
          </p>
        </div>

        {/* Card Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <div className="flex items-center space-x-1">
              <Code className="h-3 w-3" />
              <span>JSON</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>Recently updated</span>
            </div>
          </div>
          
          <Button
            size="sm"
            onClick={handleCopyClick}
            className="n8n-button-primary text-sm"
            style={{ backgroundColor: "var(--n8n-orange)" }}
          >
            <Copy className="h-3 w-3 mr-2" />
            Copy JSON
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
