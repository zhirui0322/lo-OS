import { createSignal, createRoot } from 'solid-js';

// Global reactive store for cross-component state
function createStore() {
  const [currentLocation, setCurrentLocation] = createSignal<{ id: string; name: string } | null>(null);
  const [selectedLocationId, setSelectedLocationId] = createSignal<string | null>(null);
  const [dbReady, setDbReady] = createSignal(false);

  return {
    currentLocation, setCurrentLocation,
    selectedLocationId, setSelectedLocationId,
    dbReady, setDbReady,
  };
}

export const store = createRoot(createStore);
