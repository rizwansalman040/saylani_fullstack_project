import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';
import AdminRecords from './AdminRecords';
import { getCatalogCategories } from '../UserPanel/catalogCategories';

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('orders');

  // Product State
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', category: '', imageUrl: '', description: '' });

  // Category State & Ref
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryImage, setCategoryImage] = useState(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);
  const productCategories = getCatalogCategories(categories, products);

  function showSaveError(error, fallback) {
    const expired = error.response?.status === 401;
    setFeedback({
      expired,
      error: true,
      message: expired ? 'Your admin session ended. Sign in again to continue.' : error.response?.data?.message || fallback,
    });
  }

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/products`);
      if (!Array.isArray(response.data)) throw new Error('Invalid product response');
      setProducts(response.data);
    } catch (error) { console.error('Error fetching products:', error); }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/categories`);
      if (!Array.isArray(response.data)) throw new Error('Invalid category response');
      setCategories(response.data);
    } catch (error) { console.error('Error fetching categories:', error); }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // --- Category Handlers ---
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    if (!categoryImage) return alert('Please select an image for the category');
    setCategorySaving(true);
    setFeedback(null);

    const formData = new FormData();
    formData.append('name', newCategoryName);
    formData.append('image', categoryImage);

    try {
      const { data } = await axios.post(`${API_URL}/api/categories`, formData, { withCredentials: true });
      if (!data?._id || !data.name) throw new Error('Invalid category response');
      setCategories(current => [data, ...current.filter(category => category._id !== data._id)]);
      setNewCategoryName('');
      setCategoryImage(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      setFeedback({ message: 'Category saved and available in Inventory.' });
    } catch (error) {
      console.error('Error adding category:', error);
      showSaveError(error, 'Could not save the category. Please try again.');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm("Are you sure you want to delete this category?")) {
      try {
        await axios.delete(`${API_URL}/api/categories/${id}`, { withCredentials: true });
        fetchCategories();
      } catch (error) { console.error('Error deleting category:', error); }
    }
  };

  // --- Product Handlers ---
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    if (!newProduct.category) return alert('Please select a category from the dropdown.');
    setFeedback(null);

    try {
      const { data } = await axios.post(`${API_URL}/api/products`, newProduct, { withCredentials: true });
      if (!data?._id) throw new Error('Invalid product response');
      fetchProducts();
      setNewProduct({ name: '', price: '', category: '', imageUrl: '', description: '' });
      setFeedback({ message: 'Product published.' });
    } catch (error) {
      console.error('Error adding product:', error);
      showSaveError(error, 'Could not publish the product. Please try again.');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        await axios.delete(`${API_URL}/api/products/${id}`, { withCredentials: true });
        fetchProducts();
      } catch (error) { console.error('Error deleting product:', error); }
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`, {}, { withCredentials: true });
      if (onLogout) onLogout();
    } catch (error) { console.error('Error logging out:', error); }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '40px auto', fontFamily: 'var(--font)' }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <span className="eyebrow">COMMAND CENTER</span>
          <h2 style={{ font: '800 32px var(--display)', margin: '5px 0 0' }}>Admin Dashboard<span className="brand-dot">.</span></h2>
        </div>
        <button onClick={handleLogout} className="btn btn-outline" style={{ borderColor: '#e74c3c', color: '#e74c3c' }}>
          Logout Securely
        </button>
      </div>

      <nav className="admin-nav" aria-label="Administration">
        {Object.entries({ orders: 'Orders', customers: 'Customers', inventory: 'Inventory', categories: 'Categories' }).map(([tab, label]) =>
          <button type="button" key={tab} aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>{label}</button>
        )}
      </nav>

      {feedback && <p role={feedback.error ? 'alert' : 'status'}>
        {feedback.message}{feedback.expired && <> <button className="btn btn-outline" type="button" onClick={onLogout}>Sign in again</button></>}
      </p>}

      {activeTab === 'inventory' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '40px', alignItems: 'start' }}>
          <div style={{ background: '#fff', padding: '30px', borderRadius: '14px', boxShadow: '0 5px 20px #00000008', border: '1px solid var(--line)' }}>
            <h3 style={{ font: '700 20px var(--display)', margin: '0 0 20px' }}>Add New Product</h3>
            <form onSubmit={handleProductSubmit} style={{ display: 'grid', gap: '15px' }}>
              <input type="text" placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({...newProduct, name: e.target.value})} required style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px' }}/>
              <input type="number" placeholder="Price (PKR)" value={newProduct.price} onChange={(e) => setNewProduct({...newProduct, price: e.target.value})} required style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px' }}/>

              <select
                value={newProduct.category}
                onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                required
                style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px', background: 'white' }}
              >
                <option value="">Select a Category</option>
                {productCategories.map((cat) => (
                  <option key={cat.key} value={cat.name}>{cat.name}</option>
                ))}
              </select>

              <input type="text" placeholder="Image URL" value={newProduct.imageUrl} onChange={(e) => setNewProduct({...newProduct, imageUrl: e.target.value})} required style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px' }}/>
              <textarea placeholder="Product Description" value={newProduct.description} onChange={(e) => setNewProduct({...newProduct, description: e.target.value})} required rows="3" style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px', resize: 'vertical' }}></textarea>
              <button type="submit" className="btn btn-dark" style={{ width: '100%' }}>Publish Product</button>
            </form>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '15px' }}>
            {products.map((product) => (
              <div key={product._id} style={{ background: '#fff', padding: '15px', borderRadius: '12px', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column' }}>
                <img src={product.imageUrl} alt={product.name} style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '8px', marginBottom: '10px' }} />
                <span style={{ fontSize: '10px', color: 'var(--muted)', textTransform: 'uppercase' }}>{product.category}</span>
                <strong style={{ fontSize: '14px', margin: '4px 0 8px' }}>{product.name}</strong>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 'bold' }}>Rs. {product.price}</span>
                  <button onClick={() => handleDeleteProduct(product._id)} style={{ background: '#ffeeee', color: '#e74c3c', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '40px', alignItems: 'start' }}>
          <div style={{ background: '#fff', padding: '30px', borderRadius: '14px', boxShadow: '0 5px 20px #00000008', border: '1px solid var(--line)' }}>
            <h3 style={{ font: '700 20px var(--display)', margin: '0 0 20px' }}>Create Category</h3>
            <form onSubmit={handleCategorySubmit} style={{ display: 'grid', gap: '15px' }}>
              <input
                type="text"
                placeholder="Category Name (e.g., Electronics)"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                required
                style={{ padding: '12px', border: '1px solid var(--line)', borderRadius: '8px' }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <label style={{ fontSize: '12px', fontWeight: 'bold' }}>Category Image</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={(e) => setCategoryImage(e.target.files[0])}
                  required
                  style={{ padding: '10px', border: '1px solid var(--line)', borderRadius: '8px' }}
                />
              </div>

              <button type="submit" disabled={categorySaving} className="btn btn-dark" style={{ width: '100%', marginTop: '10px' }}>
                {categorySaving ? 'Saving category…' : 'Save Category'}
              </button>
            </form>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px' }}>
            {categories.map((cat) => (
              <div key={cat._id} style={{ background: '#fff', padding: '15px', borderRadius: '12px', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <img src={cat.imageUrl} alt={cat.name} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', marginBottom: '15px' }} />
                <strong style={{ fontSize: '16px', marginBottom: '15px' }}>{cat.name}</strong>
                <button onClick={() => handleDeleteCategory(cat._id)} style={{ width: '100%', background: '#ffeeee', color: '#e74c3c', border: 'none', padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                  Delete Category
                </button>
              </div>
            ))}
            {categories.length === 0 && (
              <p style={{ color: 'var(--muted)' }}>No categories created yet.</p>
            )}
          </div>
        </div>
      )}

      {(activeTab === 'orders' || activeTab === 'customers') && <AdminRecords key={activeTab} type={activeTab} />}
    </div>
  );
};

export default AdminDashboard;
