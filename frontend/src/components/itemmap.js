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
      image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398',
      ingredients: [
        { name: 'Basmati Rice', quantity: 1000, unit: 'g' },
        { name: 'Chicken (Bone-in)', quantity: 1.5, unit: 'kg' },
        { name: 'Ginger Garlic Paste', quantity: 3, unit: 'tbsp' },
        { name: 'Onions', quantity: 4, unit: 'kg' },
        { name: 'Garam Masala', quantity: 2, unit: 'tsp' },
      ],
    },
    {
      id: 2,
      name: 'Palak Paneer',
      servings: 3,
      ingredientsCount: 8,
      price: 350,
      category: 'Vegetarian',
      status: null,
      image: 'https://images.pexels.com/photos/2474658/pexels-photo-2474658.jpeg',
      ingredients: [
        { name: 'Palak', quantity: 500, unit: 'g' },
        { name: 'Paneer', quantity: 250, unit: 'g' },
        { name: 'Onions', quantity: 2, unit: 'kg' },
        { name: 'Tomatoes', quantity: 3, unit: 'g' },
        { name: 'Garlic', quantity: 4, unit: 'g' },
        { name: 'Ginger', quantity: 1, unit: 'kg' },
        { name: 'Green Chili', quantity: 2, unit: 'g' },
        { name: 'Garam Masala', quantity: 1, unit: 'tsp' },
      ],
    },
  ];

  const [recipes, setRecipes] = useState(mockRecipes);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [ingredientList, setIngredientList] = useState([]);
  const [confirmCount, setConfirmCount] = useState(0);
  const [editingIngredientIndex, setEditingIngredientIndex] = useState(null);
  const [formData, setFormData] = useState({ name: '', quantity: 1, unit: 'g' });

  const filteredRecipes = recipes.filter((r) => {
    const matchName = r.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filter === 'All' || r.category === filter;
    return matchName && matchCat;
  });

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) alert(`Uploaded: ${file.name}`);
  };

  const convertUnits = (ingredient) => {
    const { quantity, unit } = ingredient;
    if (unit === 'g' && quantity >= 1000) return { ...ingredient, quantity: +(quantity / 1000).toFixed(2), unit: 'kg' };
    if (unit === 'ml' && quantity >= 1000) return { ...ingredient, quantity: +(quantity / 1000).toFixed(2), unit: 'L' };
    return ingredient;
  };

  const updateQuantity = (index, value) => {
    const updated = [...ingredientList];
    updated[index].quantity = Math.max(0, Number(value));
    updated[index] = convertUnits(updated[index]);
    const nonZeroCount = updated.filter((i) => i.quantity > 0).length;
    const updatedRecipes = recipes.map((r) =>
      r.id === selectedRecipe.id ? { ...r, ingredients: updated, ingredientsCount: nonZeroCount } : r
    );
    setRecipes(updatedRecipes);
    setIngredientList(updated);
  };

  const startEditingIngredient = (index) => {
    const ingredient = ingredientList[index];
    setEditingIngredientIndex(index);
    setFormData({ name: ingredient.name, quantity: ingredient.quantity, unit: ingredient.unit });
  };

  const saveIngredient = () => {
    if (!formData.name.trim()) {
      alert('Ingredient name cannot be empty');
      return;
    }
    const updated = [...ingredientList];
    updated[editingIngredientIndex] = convertUnits({
      name: formData.name,
      quantity: Math.max(0, Number(formData.quantity)),
      unit: formData.unit,
    });
    const nonZeroCount = updated.filter((i) => i.quantity > 0).length;
    const updatedRecipes = recipes.map((r) =>
      r.id === selectedRecipe.id ? { ...r, ingredients: updated, ingredientsCount: nonZeroCount } : r
    );
    setRecipes(updatedRecipes);
    setIngredientList(updated);
    setEditingIngredientIndex(null);
    setFormData({ name: '', quantity: 1, unit: 'g' });
  };

  const cancelEditing = () => {
    setEditingIngredientIndex(null);
    setFormData({ name: '', quantity: 1, unit: 'g' });
  };

  const handleConfirmAndContinue = () => {
    if (confirmCount >= 2 || selectedRecipe.status === 'confirmed') {
      setConfirmCount(0);
      setSelectedRecipe(null);
      setEditingIngredientIndex(null);
      return;
    }
    const updatedIngredients = ingredientList.map((item) => convertUnits({ ...item, quantity: item.quantity * 10 }));
    const updatedRecipes = recipes.map((r) =>
      r.id === selectedRecipe.id ? { ...r, status: 'confirmed', ingredients: updatedIngredients } : r
    );
    setRecipes(updatedRecipes);
    setIngredientList(updatedIngredients);
    setConfirmCount((prev) => prev + 1);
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
    padding: 0,
  };

  if (selectedRecipe) {
    return (
      <div style={{ padding: 16, maxWidth: 400, margin: '0 auto', fontFamily: 'sans-serif' }}>
        <img
          src={selectedRecipe.image || 'https://via.placeholder.com/300x150?text=No+Image'}
          alt="Dish"
          style={{ width: '100%', borderRadius: 12, marginBottom: 16 }}
        />
        <div style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>
          Ingredients for {Math.pow(10, confirmCount)} plate{Math.pow(10, confirmCount) > 1 ? 's' : ''}
        </div>
        <div style={{ background: '#fff', padding: 16, borderRadius: 12, marginTop: 16 }}>
          <h4 style={{ marginBottom: 16 }}>Ingredients</h4>
          {ingredientList.map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: '#f8f8f8',
                borderRadius: 10,
                padding: 12,
                marginBottom: 12,
                border: '1px solid #e0e0e0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {editingIngredientIndex === idx ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ingredient Name"
                    style={{ fontWeight: 500, border: '1px solid #ccc', borderRadius: 6, padding: 4 }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      style={{ width: 60, textAlign: 'center', border: '1px solid #ccc', borderRadius: 6, padding: 4, appearance: 'none' }}
                    />
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      style={{ border: '1px solid #ccc', borderRadius: 6, padding: 4 }}
                    >
                      {['g', 'kg', 'ml', 'L', 'tsp', 'tbsp'].map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button
                      onClick={saveIngredient}
                      style={{
                        flex: 1,
                        padding: 6,
                        borderRadius: 6,
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        fontWeight: 'bold',
                      }}
                    >
                      Save
                    </button>
                    <button
                      onClick={cancelEditing}
                      style={{
                        flex: 1,
                        padding: 6,
                        borderRadius: 6,
                        background: '#ccc',
                        color: '#000',
                        border: 'none',
                        fontWeight: 'bold',
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    style={{ fontWeight: 500, flex: 1, cursor: item.name === 'New Ingredient' ? 'pointer' : 'default' }}
                    onClick={() => item.name === 'New Ingredient' && startEditingIngredient(idx)}
                  >
                    {item.name}
                  </div>
                  {item.name !== 'New Ingredient' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 150, justifyContent: 'flex-end' }}>
                      <button onClick={() => updateQuantity(idx, item.quantity - 1)} style={squareBtnStyle}>−</button>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(idx, e.target.value)}
                        style={{ width: 60, textAlign: 'center', border: '1px solid #ccc', borderRadius: 6, padding: 4, appearance: 'none' }}
                      />
                      <button onClick={() => updateQuantity(idx, item.quantity + 1)} style={squareBtnStyle}>＋</button>
                      <div style={{ fontWeight: 500, minWidth: 30, textAlign: 'left' }}>{item.unit}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          <button
            onClick={() => {
              const newIngredient = { name: 'New Ingredient', quantity: 1, unit: 'g' };
              const updatedIngredients = [...ingredientList, newIngredient];
              const updatedRecipes = recipes.map((r) =>
                r.id === selectedRecipe.id
                  ? {
                      ...r,
                      ingredients: updatedIngredients,
                      ingredientsCount: updatedIngredients.filter((i) => i.quantity > 0).length,
                    }
                  : r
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
              cursor: 'pointer',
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
            fontSize: 16,
          }}
        >
          ✅ Confirm and Continue
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 400, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
        <button
          onClick={() => window.history.back()}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            marginRight: 10,
            padding: 0,
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 18L9 12L15 6" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h3 style={{ margin: 0 }}>Recipe List</h3>
      </div>
      <input
        type="text"
        placeholder="Search ingredients..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', padding: 10, marginBottom: 16, borderRadius: 6, border: '1px solid #ccc' }}
      />
      <div style={{ background: '#0d1117', borderRadius: 10, padding: 20, marginBottom: 16, textAlign: 'center' }}>
        <label htmlFor="camera-upload" style={{ cursor: 'pointer' }}>
          <div
            style={{
              width: 120,
              height: 120,
              border: '2px dashed #ccc',
              margin: '0 auto',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: 28 }}>📷</span>
          </div>
          <div style={{ color: 'white', marginTop: 10 }}>Scan Menu to Auto-Fill Recipes</div>
        </label>
        <input id="camera-upload" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['All', 'Vegetarian', 'Non-Vegetarian'].map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            style={{
              flex: 1,
              padding: 8,
              borderRadius: 8,
              background: filter === c ? '#000' : '#f0f0f0',
              color: filter === c ? '#fff' : '#000',
              border: 'none',
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {filteredRecipes.map((r) => {
        const isEditing = r.editing;

        const handleUpdateRecipeField = (id, field, value) => {
          setRecipes((prev) =>
            prev.map((rec) =>
              rec.id === id ? { ...rec, [field]: value } : rec
            )
          );
        };

        const toggleEditMode = (id) => {
          setRecipes((prev) =>
            prev.map((rec) =>
              rec.id === id ? { ...rec, editing: !rec.editing } : rec
            )
          );
        };

        return (
          <div
            key={r.id}
            style={{
              background: '#fff',
              padding: 12,
              borderRadius: 10,
              marginBottom: 12,
              border: '1px solid #eee',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
              position: 'relative',
              transition: 'transform 0.2s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.02)')}
            onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                toggleEditMode(r.id);
              }}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                fontSize: 16,
                cursor: 'pointer',
                color: '#888',
              }}
            >
              ✏️
            </div>

            {isEditing ? (
              <div>
                <h4 style={{ marginBottom: 10 }}>Edit Recipe</h4>
                <label style={{ display: 'block', marginBottom: 4 }}>Item Name</label>
                <input
                  type="text"
                  value={r.name}
                  onChange={(e) => handleUpdateRecipeField(r.id, 'name', e.target.value)}
                  style={{ fontWeight: 'bold', fontSize: 16, width: '100%', marginBottom: 8, padding: 6, borderRadius: 6 }}
                />
                <label style={{ display: 'block', marginBottom: 4 }}>Servings</label>
                <input
                  type="number"
                  value={r.servings}
                  onChange={(e) => handleUpdateRecipeField(r.id, 'servings', parseInt(e.target.value))}
                  style={{ fontSize: 14, width: '100%', marginBottom: 8, padding: 6, borderRadius: 6 }}
                />
                <label style={{ display: 'block', marginBottom: 4 }}>Price (₹)</label>
                <input
                  type="number"
                  value={r.price}
                  onChange={(e) => handleUpdateRecipeField(r.id, 'price', parseInt(e.target.value))}
                  style={{ fontSize: 14, width: '100%', marginBottom: 8, padding: 6, borderRadius: 6 }}
                />
                <label style={{ display: 'block', marginBottom: 4 }}>No. of Ingredients</label>
                <input
                  type="number"
                  value={r.ingredientsCount}
                  onChange={(e) => handleUpdateRecipeField(r.id, 'ingredientsCount', parseInt(e.target.value))}
                  style={{ fontSize: 14, width: '100%', marginBottom: 8, padding: 6, borderRadius: 6 }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleEditMode(r.id);
                    }}
                    style={{
                      padding: 6,
                      borderRadius: 6,
                      background: '#ccc',
                      color: '#000',
                      border: 'none',
                      fontWeight: 'bold',
                      flex: 1,
                      marginRight: 10,
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleEditMode(r.id);
                    }}
                    style={{
                      padding: 6,
                      borderRadius: 6,
                      background: '#28a745',
                      color: 'white',
                      border: 'none',
                      fontWeight: 'bold',
                      flex: 1,
                    }}
                  >
                    ✅ Save
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => {
                  setSelectedRecipe(r);
                  setConfirmCount(0);
                  setIngredientList(r.ingredients || []);
                }}
              >
                <div style={{ fontWeight: 'bold' }}>{r.name}</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  🍽 {r.servings} servings ・ 🧂 {r.ingredientsCount} ingredients
                </div>
                <div style={{ fontSize: 14, marginTop: 4 }}>₹ {r.price}</div>
                <div
                  style={{
                    fontSize: 12,
                    marginTop: 4,
                    fontWeight: 'bold',
                    color: r.status === 'confirmed' ? 'green' : '#999',
                  }}
                >
                  {r.status === 'confirmed' ? '✔ Confirmed' : 'Status'}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default RecipeListScreen;