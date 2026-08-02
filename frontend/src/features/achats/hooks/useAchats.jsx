import { useState, useCallback } from 'react';
import { achatsApi } from '@/api/achats';
import { useAuth } from '@/auth/useAuth';

export function useAchats() {
  const { token } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);

  const createAchat = useCallback(async (data) => {
    setIsProcessing(true);
    try {
      const response = await achatsApi.create(data, token);
      return response;
    } catch (err) {
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, [token]);

  return { createAchat, isProcessing };
}