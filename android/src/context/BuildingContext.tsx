import React, {createContext, useContext, useState, useCallback} from 'react';
import {Building} from '../types';

interface BuildingContextValue {
  selectedBuildingId: number;
  selectBuilding: (id: number) => void;
  buildings: Building[];
  setBuildings: (buildings: Building[]) => void;
}

const BuildingContext = createContext<BuildingContextValue | null>(null);

export function BuildingProvider({children}: {children: React.ReactNode}) {
  const [selectedBuildingId, setSelectedBuildingId] = useState(1);
  const [buildings, setBuildings] = useState<Building[]>([]);

  const selectBuilding = useCallback((id: number) => {
    setSelectedBuildingId(id);
  }, []);

  return (
    <BuildingContext.Provider value={{selectedBuildingId, selectBuilding, buildings, setBuildings}}>
      {children}
    </BuildingContext.Provider>
  );
}

export function useBuilding(): BuildingContextValue {
  const ctx = useContext(BuildingContext);
  if (!ctx) throw new Error('useBuilding must be used within BuildingProvider');
  return ctx;
}
