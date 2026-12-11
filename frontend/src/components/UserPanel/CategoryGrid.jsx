import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';

const CategoryGrid = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/categories`);
        setCategories(response.data);
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    fetchCategories();
  }, []);

  return (
    <section className="section page-width" id="categories">
      <div className="section-heading">
        <div>
          <h2>Shop by category<span className="brand-dot">.</span></h2>
        </div>
        <a href="#shop" className="view-all">View all <span>→</span></a>
      </div>

      {categories.length === 0 ? (
        <div style={{ padding: '40px', background: '#fff', borderRadius: '14px', textAlign: 'center', border: '1px solid var(--line)' }}>
          <p style={{ color: 'var(--muted)', margin: 0 }}>No categories have been added yet.</p>
        </div>
      ) : (
        <div className="category-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
          {/* We use .slice(0, 4) so we only show the 4 most recent categories to keep the design clean */}
          {categories.slice(0, 4).map((cat, index) => (
            <div
              key={cat._id}
              style={{
                position: 'relative',
                height: '300px',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 10px 30px #00000015',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '20px'
              }}
            >
              {/* Background Image */}
              <img
                src={cat.imageUrl}
                alt={cat.name}
                loading="lazy"
                decoding="async"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  zIndex: 1
                }}
              />

              {/* Dark Gradient Overlay for Text Readability */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 50%)',
                  zIndex: 2
                }}
              ></div>

              {/* Category Content */}
              <div style={{ position: 'relative', zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontWeight: 'bold', letterSpacing: '1px' }}>
                    0{index + 1} / COLLECTION
                  </span>
                  <h3 style={{ color: 'white', margin: '5px 0 0', fontSize: '24px', fontFamily: 'var(--display)' }}>
                    {cat.name}
                  </h3>
                </div>
                <button
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    color: 'white',
                    width: '35px',
                    height: '35px',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    backdropFilter: 'blur(5px)'
                  }}
                >
                  ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default CategoryGrid;
