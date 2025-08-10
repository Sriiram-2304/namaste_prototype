import React, { useState } from 'react';

const RecipeListScreen = () => {
  const mockRecipes = [
    {
      id: 1,
      name: 'Butter Chicken',
      servings: 4,
      ingredientsCount: 5,
      price: 450,
      category: 'Non-Vegetarian',
      status: null,
      image: '',
    },
    {
      id: 2,
      name: 'Palak Paneer',
      servings: 3,
      ingredientsCount: 8,
      price: 350,
      category: 'Vegetarian',
      status: null,
      image: 'https://via.placeholder.com/300x150?text=Palak+Paneer',
    }
  ];

  const mockIngredients = [
    { name: "Basmati Rice", quantity: 1000, unit: "g" },
    { name: "Chicken (Bone-in)", quantity: 1.5, unit: "kg" },
    { name: "Ginger Garlic Paste", quantity: 3, unit: "tbsp" },
    { name: "Onions", quantity: 4, unit: "med" },
    { name: "Garam Masala", quantity: 2, unit: "tsp" },
  ];

  const [recipes, setRecipes] = useState(mockRecipes);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [editedRecipe, setEditedRecipe] = useState(null);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [ingredientList, setIngredientList] = useState(mockIngredients);
  const [editedIngredient, setEditedIngredient] = useState(null);
  const [confirmCount, setConfirmCount] = useState(0);

  const filteredRecipes = recipes.filter(r => {
    const matchName = r.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filter === 'All' || r.category === filter;
    return matchName && matchCat;
  });

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) alert(`Uploaded: ${file.name}`);
  };

  const handleEditChange = (field, value) => {
    setEditedRecipe({ ...editedRecipe, [field]: value });
  };

  const saveChanges = () => {
    const updated = recipes.map(r =>
      r.id === editedRecipe.id
        ? { ...editedRecipe, status: r.status }
        : r
    );
    setRecipes(updated);
    setEditedRecipe(null);
  };

  const updateQuantity = (index, delta) => {
    const updated = [...ingredientList];
    updated[index].quantity = Math.max(0, updated[index].quantity + delta);
    const nonZeroCount = updated.filter(i => i.quantity > 0).length;
    const updatedRecipes = recipes.map(r =>
      r.id === selectedRecipe.id ? { ...r, ingredientsCount: nonZeroCount } : r
    );
    setRecipes(updatedRecipes);
    setIngredientList(updated);
  };

  const handleConfirmAndContinue = () => {
    if (confirmCount >= 2) {
      setConfirmCount(0);
      setSelectedRecipe(null); // go back to main
      return;
    }

    const updatedIngredients = ingredientList.map(item => ({
      ...item,
      quantity: item.quantity * 10
    }));
    setIngredientList(updatedIngredients);

    const updatedRecipes = recipes.map(r =>
      r.id === selectedRecipe.id
        ? { ...r, status: 'confirmed' }
        : r
    );
    setRecipes(updatedRecipes);

    setConfirmCount(prev => prev + 1);
  };

  const squareBtnStyle = {
    width: 28,
    height: 28,
    borderRadius: 6,
    border: '1px solid #ccc',
    backgroundColor: '#f9f9f9',
    fontWeight: 'bold',
    fontSize: 18,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0
  };

  if (selectedRecipe) {
    return (
      <div style={{ padding: 16, maxWidth: 400, margin: '0 auto', fontFamily: 'sans-serif' }}>
        <img src={selectedRecipe.image} alt="Dish" style={{ width: '100%', borderRadius: 12, marginBottom: 16 }} />

        <div style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>
          Ingredients for {Math.pow(10, confirmCount)} plate{Math.pow(10, confirmCount) > 1 ? 's' : ''}
        </div>

        <div style={{ background: '#fff', padding: 16, borderRadius: 12, marginTop: 16 }}>
          <h4 style={{ marginBottom: 16 }}>Ingredients</h4>

          {ingredientList.map((item, idx) => (
            <div key={idx} style={{
              backgroundColor: '#f8f8f8',
              borderRadius: 10,
              padding: 12,
              marginBottom: 12,
              border: '1px solid #e0e0e0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div
                style={{ fontWeight: 500, flex: 1, cursor: 'pointer' }}
                onClick={() => setEditedIngredient({ ...item, index: idx })}
              >
                {item.name}
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0,
                minWidth: 150,
                justifyContent: 'flex-end'
              }}>
                <button onClick={() => updateQuantity(idx, -1)} style={squareBtnStyle}>−</button>
                <div style={{ width: 40, textAlign: 'center', fontWeight: 600 }}>{item.quantity}</div>
                <button onClick={() => updateQuantity(idx, 1)} style={squareBtnStyle}>＋</button>
                <div style={{ fontWeight: 500, minWidth: 30, textAlign: 'left' }}>{item.unit}</div>
              </div>
            </div>
          ))}

          <button
            onClick={() => {
              const newIngredient = { name: "New Ingredient", quantity: 1, unit: "g" };
              const updatedIngredients = [...ingredientList, newIngredient];
              const updatedRecipes = recipes.map(r =>
                r.id === selectedRecipe.id ? { ...r, ingredientsCount: updatedIngredients.filter(i => i.quantity > 0).length } : r
              );
              setIngredientList(updatedIngredients);
              setRecipes(updatedRecipes);
            }}
            style={{
              marginTop: 16,
              padding: 10,
              width: '100%',
              background: '#eee',
              border: '1px dashed #ccc',
              borderRadius: 8,
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            ➕ Add Ingredient
          </button>
        </div>

        <button
          onClick={handleConfirmAndContinue}
          style={{
            marginTop: 20,
            width: '100%',
            padding: 14,
            background: 'green',
            color: '#fff',
            fontWeight: 'bold',
            borderRadius: 10,
            border: 'none',
            fontSize: 16
          }}>
          ✅ Confirm and Continue
        </button>

        {editedIngredient && (
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}>
            <div style={{
              background: '#fff',
              borderRadius: 10,
              padding: 20,
              width: '90%',
              maxWidth: 320
            }}>
              <h4>Edit Ingredient</h4>

              <label>Name</label>
              <input
                type="text"
                value={editedIngredient.name}
                onChange={e => setEditedIngredient({ ...editedIngredient, name: e.target.value })}
                style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
              />

              <label>Quantity</label>
              <input
                type="number"
                value={editedIngredient.quantity}
                onChange={e => setEditedIngredient({ ...editedIngredient, quantity: Number(e.target.value) })}
                style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
              />

              <label>Unit</label>
              <input
                type="text"
                value={editedIngredient.unit}
                onChange={e => setEditedIngredient({ ...editedIngredient, unit: e.target.value })}
                style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
                <button onClick={() => setEditedIngredient(null)} style={{ padding: 10, flex: 1, marginRight: 10 }}>
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const updated = [...ingredientList];
                    updated[editedIngredient.index] = {
                      name: editedIngredient.name,
                      quantity: editedIngredient.quantity,
                      unit: editedIngredient.unit
                    };
                    setIngredientList(updated);

                    const updatedRecipes = recipes.map(r =>
                      r.id === selectedRecipe.id ? { ...r, ingredientsCount: updated.filter(i => i.quantity > 0).length } : r
                    );
                    setRecipes(updatedRecipes);
                    setEditedIngredient(null);
                  }}
                  style={{ padding: 10, flex: 1, background: 'green', color: '#fff', border: 'none', borderRadius: 6 }}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 400, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h3 style={{ marginBottom: 10 }}>Recipe List</h3>

      <input
        type="text"
        placeholder="Search ingredients..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{
          width: '100%',
          padding: 10,
          marginBottom: 16,
          borderRadius: 6,
          border: '1px solid #ccc'
        }}
      />

      <div style={{
        background: '#0d1117',
        borderRadius: 10,
        padding: 20,
        marginBottom: 16,
        textAlign: 'center'
      }}>
        <label htmlFor="camera-upload" style={{ cursor: 'pointer' }}>
          <div style={{
            width: 120,
            height: 120,
            border: '2px dashed #ccc',
            margin: '0 auto',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: 28 }}>📷</span>
          </div>
          <div style={{ color: 'white', marginTop: 10 }}>Scan Menu to Auto-Fill Recipes</div>
        </label>
        <input
          id="camera-upload"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['All', 'Vegetarian', 'Non-Vegetarian'].map(c => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            style={{
              flex: 1,
              padding: 8,
              borderRadius: 8,
              background: filter === c ? '#000' : '#f0f0f0',
              color: filter === c ? '#fff' : '#000',
              border: 'none'
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {filteredRecipes.map(r => (
        <div key={r.id} style={{
          background: '#fff',
          padding: 12,
          borderRadius: 10,
          marginBottom: 12,
          border: '1px solid #eee'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 'bold', cursor: 'pointer' }} onClick={() => {
              setSelectedRecipe(r);
              setConfirmCount(0);
              setIngredientList(mockIngredients);
            }}>{r.name}</div>
            <button onClick={() => setEditedRecipe(r)} style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 16
            }}>✏️</button>
          </div>
          <div style={{ fontSize: 13, marginTop: 4 }}>
            🍽 {r.servings} servings ・ 🧂 {r.ingredientsCount} ingredients
          </div>
          <div style={{ fontSize: 14, marginTop: 4 }}>₹ {r.price}</div>
          <div style={{
            fontSize: 12,
            marginTop: 4,
            fontWeight: 'bold',
            color: r.status === 'confirmed' ? 'green' : '#999'
          }}>
            {r.status === 'confirmed' ? '✔ Confirmed' : 'Status'}
          </div>
        </div>
      ))}

      {editedRecipe && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 10,
            padding: 20,
            width: '90%',
            maxWidth: 320
          }}>
            <h4>Edit Recipe</h4>

            <label>Name</label>
            <input
              type="text"
              value={editedRecipe.name}
              onChange={e => handleEditChange('name', e.target.value)}
              style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
            />

            <label>Servings</label>
            <input
              type="number"
              value={editedRecipe.servings}
              onChange={e => handleEditChange('servings', Number(e.target.value))}
              style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
            />

            <label>Price (₹)</label>
            <input
              type="number"
              value={editedRecipe.price}
              onChange={e => handleEditChange('price', Number(e.target.value))}
              style={{ width: '100%', padding: 6, marginBottom: 10, borderRadius: 6 }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
              <button onClick={() => setEditedRecipe(null)} style={{ padding: 10, flex: 1, marginRight: 10 }}>Cancel</button>
              <button onClick={saveChanges} style={{ padding: 10, flex: 1, background: 'green', color: '#fff', border: 'none', borderRadius: 6 }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipeListScreen;
