/*import React, { useState } from 'react';
import './App.css';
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
    </div>
  );
}

export default App;
*/

import React from "react";
import Abc from "./components/itemmap"; // assuming your main component file is Abc.js

function App() {
  return (
    <div className="App">
      <Abc />
    </div>
  );
}

export default App;