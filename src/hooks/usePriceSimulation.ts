import { useState, useEffect, useCallback } from 'react';
import { simulatePriceChanges, getAllPrices } from '@/data/stocks';

interface UsePriceSimulationOptions {
  interval?: number; // Update interval in ms (default: 5000)
  enabled?: boolean;
}

export function usePriceSimulation(options: UsePriceSimulationOptions = {}) {
  const { interval = 5000, enabled = true } = options;
  const [prices, setPrices] = useState<Record<string, number>>(getAllPrices());
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const updatePrices = useCallback(() => {
    simulatePriceChanges();
    setPrices(getAllPrices());
    setLastUpdate(new Date());
  }, []);

  useEffect(() => {
    if (!enabled) return;

    // Initial simulation
    updatePrices();

    // Set up interval for continuous updates
    const timer = setInterval(updatePrices, interval);

    return () => clearInterval(timer);
  }, [enabled, interval, updatePrices]);

  return {
    prices,
    lastUpdate,
    refreshPrices: updatePrices,
  };
}
