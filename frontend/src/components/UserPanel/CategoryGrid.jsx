import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';
import { getCatalogCategories } from './catalogCategories';

export default function CategoryGrid({ products, catalogState, selected, onSelect }) {
  const [categories, setCategories] = useState([]);
  const [categoryState, setCategoryState] = useState('loading');

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API_URL}/api/categories`, {
      withCredentials: false,
      timeout: 75000,
      signal: controller.signal,
    }).then(({ data }) => {
      if (!Array.isArray(data)) throw new Error('Categories unavailable');
      setCategories(data);
      setCategoryState('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setCategoryState('error');
    });
    return () => controller.abort();
  }, []);

  const cards = getCatalogCategories(categories, products);
  const loading = categoryState === 'loading' || catalogState === 'loading';
  const failed = categoryState === 'error' || catalogState === 'error';

  return (
    <section className="section page-width" id="categories">
      <div className="section-heading">
        <h2>Shop by category<span className="brand-dot">.</span></h2>
        <a href="#shop" className="view-all" onClick={() => onSelect(null)}>View all products</a>
      </div>

      {cards.length ? (
        <div className="category-grid">
          {cards.map(card => (
            <a key={card.key} href="#shop" className="category-card storefront-category"
              aria-current={selected?.key === card.key ? 'true' : undefined}
              onClick={() => onSelect(card)}>
              {card.imageUrl && <img src={card.imageUrl} alt="" loading="lazy" decoding="async" />}
              <span className="cat-name">{card.name}</span>
              <span className="cat-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      ) : (
        <p className="empty-state" role="status">
          {loading ? 'Loading categories…' : failed ? 'Categories could not be loaded.' : 'No categories are available yet.'}
        </p>
      )}
    </section>
  );
}
