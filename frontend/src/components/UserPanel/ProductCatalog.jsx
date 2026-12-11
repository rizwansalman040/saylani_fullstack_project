import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../../config';
import DeliveryCheckout from './DeliveryCheckout';
import OrderConfirmation from './OrderConfirmation';
import Hero from './Hero';
import CategoryGrid from './CategoryGrid';
import { categoryKey } from './catalogCategories';
import PromoBlock from './PromoBlock';

export default function ProductCatalog() {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('nova_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [catalogState, setCatalogState] = useState('loading');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [cartVersion, setCartVersion] = useState(0);

  useEffect(() => {
    sessionStorage.setItem('nova_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API_URL}/api/products?view=catalog`, {
      withCredentials: false,
      timeout: 75000,
      signal: controller.signal,
    }).then(({ data }) => {
      if (!Array.isArray(data)) throw new Error('Catalog unavailable');
      setProducts(data);
      setCatalogState('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogState('error');
    });
    return () => controller.abort();
  }, [attempt]);

  function updateCart(update) {
    sessionStorage.removeItem('nova_checkout_id');
    setCart(update);
    setConfirmation(null);
    setCartVersion(version => version + 1);
  }

  const cartTotal = cart.reduce((total, item) => total + Math.round(Number(item.price) * 100), 0) / 100;
  const visibleProducts = category
    ? products.filter(product => categoryKey(product.category) === category.key)
    : products;

  return (
    <>
      <Hero />
      <CategoryGrid products={products} catalogState={catalogState} selected={category} onSelect={setCategory} />
      <section className="section shop-section" id="shop">
        <div className="page-width shop-layout">
          <div>
            <div className="section-heading shop-heading">
              <h2>{category?.name ?? 'Live Storefront'}<span className="brand-dot">.</span></h2>
              {category && <button type="button" className="btn btn-outline" onClick={() => setCategory(null)}>Show all products</button>}
            </div>
            {catalogState === 'loading' ? (
              <div className="empty-state" role="status"><h3>Loading products…</h3></div>
            ) : catalogState === 'error' ? (
              <div className="empty-state" role="alert">
                <h3>Products could not be loaded</h3>
                <button className="btn btn-outline" onClick={() => {
                  setCatalogState('loading');
                  setAttempt(value => value + 1);
                }}>Try again</button>
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="empty-state" role="status">
                <h3>{category ? 'No products in this category yet' : 'No products available yet'}</h3>
              </div>
            ) : (
              <div className="product-grid">
                {visibleProducts.map(product => (
                  <article key={product._id} className="product-card">
                    <div className="product-image-wrap">
                      <img src={product.imageUrl} alt={product.name} loading="lazy" decoding="async" />
                    </div>
                    <div className="product-meta">
                      <span className="product-category">{product.category}</span>
                      <h3 className="product-title">{product.name}</h3>
                      <div className="product-bottom"><span className="price">Rs. {product.price}</span></div>
                      <button type="button" className="btn btn-outline product-add" disabled={checkoutBusy || cart.length >= 100}
                        aria-label={`Add ${product.name} to bag`}
                        onClick={() => updateCart(items => [...items, product])}>Add to bag</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
          <aside className="shop-cart" id="shopping-cart" aria-label="Shopping cart">
            <h3>Shopping cart</h3>
            <p className="cart-count" role="status" aria-atomic="true">{cart.length} {cart.length === 1 ? 'item' : 'items'}</p>
            {confirmation ? (
              <>
                <p role="status">Order submitted. <Link to="/orders">View My Orders</Link></p>
                <OrderConfirmation order={confirmation} />
              </>
            ) : cart.length === 0 ? <p>Your cart is empty.</p> : (
              <>
                <div className="cart-items">
                  {cart.map((item, index) => (
                    <div className="cart-line" key={index}>
                      <div><strong>{item.name}</strong><br /><small>Rs. {item.price}</small></div>
                      <button className="remove-item" aria-label={`Remove ${item.name}`} disabled={checkoutBusy}
                        onClick={() => updateCart(items => items.filter((_, position) => position !== index))}>×</button>
                    </div>
                  ))}
                </div>
                <DeliveryCheckout key={cartVersion} cart={cart} total={cartTotal}
                  onPriceChange={items => setCart(current => current.map((item, index) => ({
                    ...item,
                    name: items[index].name,
                    price: items[index].price,
                  })))}
                  onBusy={setCheckoutBusy} onComplete={order => {
                    sessionStorage.removeItem('nova_checkout_id');
                    setCart([]);
                    setConfirmation(order);
                  }} />
              </>
            )}
          </aside>
        </div>
      </section>
      <PromoBlock />
    </>
  );
}
