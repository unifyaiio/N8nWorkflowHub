import React, { createContext, useContext, useState, useEffect } from 'react';
import { PlanResponse } from '@shared/schema';

interface PlanContextType {
  plan: PlanResponse | null;
  usageCount: number;
  isLoading: boolean;
  incrementUsage: () => void;
  canViewWorkflow: boolean;
  refreshPlan: () => Promise<void>;
}

const PlanContext = createContext<PlanContextType | undefined>(undefined);

export const usePlan = () => {
  const context = useContext(PlanContext);
  if (!context) {
    throw new Error('usePlan must be used within a PlanProvider');
  }
  return context;
};

interface PlanProviderProps {
  children: React.ReactNode;
}

export const PlanProvider = ({ children }: PlanProviderProps) => {
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [usageCount, setUsageCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlan = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      const response = await fetch('https://api.yner.io/webhook/get_n8n_plan', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Plan response:', result);
        
        if (Array.isArray(result) && result.length > 0) {
          const planData = result[0];
          setPlan(planData);
          
          // For free plans, the "limit" from API is actually the current usage count
          // and the max limit is always 10
          if (planData.plan === 'free') {
            const currentUsage = parseInt(planData.limit) || 0;
            setUsageCount(currentUsage);
            // Override the limit to be the max allowed (10)
            planData.limit = '10';
          } else if (planData.plan === 'monthly' || planData.plan === 'yearly') {
            // Monthly and yearly plans have unlimited access
            setUsageCount(0); // Usage doesn't matter for unlimited plans
            planData.limit = 'unlimited';
          } else {
            // For other plans, load usage from localStorage
            const savedUsage = localStorage.getItem('workflow_usage_count');
            setUsageCount(savedUsage ? parseInt(savedUsage) : 0);
          }
        }
      } else if (response.status === 401) {
        // Handle JWT expiration
        console.error('JWT expired, redirecting to login');
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return;
      } else {
        console.error('Failed to fetch plan:', response.status);
        
        // Check for JWT expiration on 403 errors
        if (response.status === 403) {
          const errorText = await response.text();
          if (errorText.includes('jwt expired') || errorText.includes('invalid signature')) {
            localStorage.removeItem('auth_token');
            window.location.href = '/login';
            return;
          }
        }
      }
    } catch (error) {
      console.error('Error fetching plan:', error);
      // Check if error is related to JWT expiration
      if (error instanceof Error && error.message.includes('401')) {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const incrementUsage = () => {
    if (plan?.plan === 'free') {
      const newCount = usageCount + 1;
      setUsageCount(newCount);
      // For free plans, we don't store in localStorage since it comes from API
      // The API will track the actual usage
    } else {
      // For paid plans, track locally
      const newCount = usageCount + 1;
      setUsageCount(newCount);
      localStorage.setItem('workflow_usage_count', newCount.toString());
    }
  };

  const canViewWorkflow = () => {
    if (!plan) return false;
    // Monthly and yearly plans have unlimited access
    if (plan.plan === 'monthly' || plan.plan === 'yearly') return true;
    
    // Free plans have limit of 10
    if (plan.plan === 'free') {
      const limit = parseInt(plan.limit);
      return usageCount < limit;
    }
    
    return false;
  };

  const refreshPlan = async () => {
    setIsLoading(true);
    await fetchPlan();
  };

  useEffect(() => {
    fetchPlan();
  }, []);

  return (
    <PlanContext.Provider value={{
      plan,
      usageCount,
      isLoading,
      incrementUsage,
      canViewWorkflow: canViewWorkflow(),
      refreshPlan,
    }}>
      {children}
    </PlanContext.Provider>
  );
};