import React, { useState } from 'react';
import './App.css';
import ConnectionStatus from './components/ConnectionStatus';
import MapStep1 from './components/map';
import KitchenUnitsStep from './components/map1';
import SupplierConversions from './components/map2';
import UnitMappingComplete from './components/map3';
import RecipeListScreen from './components/itemmap';

function App() {
  const [currentStep, setCurrentStep] = useState('map');

  const goTo = (step) => {
    setCurrentStep(step);
  };

  return (
    <div className="App">
      <ConnectionStatus>
        <main className="app-main">
          {currentStep === 'map' && (
            <MapStep1 goTo={goTo} />
          )}
          {currentStep === 'map1' && (
            <KitchenUnitsStep goTo={goTo} />
          )}
          {currentStep === 'map2' && (
            <SupplierConversions goTo={goTo} />
          )}
          {currentStep === 'map3' && (
            <UnitMappingComplete goTo={goTo} />
          )}
          {currentStep === 'dashboard' && (
            <RecipeListScreen goTo={goTo} />
          )}
        </main>
      </ConnectionStatus>
    </div>
  );
}

export default App;