import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';
import { Link } from 'react-router-dom';

const orderDate = new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' });

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (cancelling) return;
    const controller = new AbortController();
    let inFlight = false;
    let loaded = false;
    async function fetchOrders() {
      if (inFlight) return;
      inFlight = true;
      try {
        const { data } = await axios.get(`${API_URL}/api/orders/myorders`, {
          withCredentials: true,
          signal: controller.signal,
          timeout: 30000,
        });
        if (controller.signal.aborted) return;
        if (!Array.isArray(data)) throw new Error('Invalid order list');
        loaded = true;
        setOrders(data);
        setNow(Date.now());
        setError(null);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        if (requestError.response?.status === 401) setError('login');
        else if (requestError.response?.status === 403) setError(requestError.response.data?.message || 'This account cannot access orders.');
        else if (!loaded) setError('load');
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    fetchOrders();
    function refreshWhenVisible() {
      if (!document.hidden) fetchOrders();
    }
    const refresh = window.setInterval(refreshWhenVisible, 15000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      controller.abort();
      window.clearInterval(refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [cancelling]);

  useEffect(() => {
    const deadlines = orders.map(order => Date.parse(order.cancellableUntil)).filter(deadline => deadline > now);
    if (!deadlines.length) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, Math.min(...deadlines) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [orders, now]);

  async function cancelOrder(order) {
    if (!window.confirm('Cancel this order? It will stay in My Orders as Cancelled.')) return;
    setCancelling(order._id);
    setCancelError('');
    setNotice('');
    try {
      const { data } = await axios.patch(`${API_URL}/api/orders/myorders/${order._id}/cancel`);
      setOrders(current => current.map(item => item._id === data._id ? data : item));
      setNotice('Order cancelled.');
    } catch (requestError) {
      const status = requestError.response?.status;
      if (status === 401) setError('login');
      else setCancelError(requestError.response?.data?.message || 'Could not cancel the order. Please try again.');
    } finally {
      setCancelling(null);
    }
  }

  return (
    <section className="section page-width customer-orders">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ORDER HISTORY</span>
          <h2>My Orders<span className="brand-dot">.</span></h2>
        </div>
      </div>

      <p>You can cancel a pending order within two hours of placing it. Delivery charges apply to returns.</p>
      {notice && <p role="status">{notice}</p>}
      {cancelError && <p role="alert">{cancelError}</p>}
      {isLoading ? (
        <p>Loading orders...</p>
      ) : error ? (
        <p role="alert">{error === 'login' ? <Link to="/login?returnTo=orders">Log in to see your orders</Link>
          : error === 'load' ? 'Could not load your orders. Refresh to try again.' : error}</p>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <span>📦</span>
          <h3>No orders yet</h3>
          <p>When you place an order, it will show up here.</p>
          <Link to="/" className="btn btn-dark" style={{ marginTop: '20px' }}>Start Shopping</Link>
        </div>
      ) : (
        <div className="customer-order-list">
          {orders.map((order) => (
            <article key={order._id} className="customer-order">
              <div className="customer-order-header">
                <div>
                  <span className="customer-order-reference">Order {order._id}</span>
                  <p>{orderDate.format(new Date(order.createdAt))}</p>
                </div>
                <span className="admin-status order-status" data-status={order.status}>
                  {order.status === 'Pending' ? 'Applied' : order.status}
                </span>
              </div>
              
              {order.paymentMethod === 'cash_on_delivery' && <p>Payment method · Cash on delivery</p>}
              <div className="customer-order-items">
                {order.orderItems.map((item, index) => (
                  <div key={item._id ?? index} className="customer-order-line">
                    <span>{item.name}</span>
                    <span>Rs. {item.price}</span>
                  </div>
                ))}
              </div>
              
              <div className="customer-order-line customer-order-total">
                <span>Total:</span>
                <span>Rs. {order.totalPrice}</span>
              </div>
              {Date.parse(order.cancellableUntil) > now && (
                <button type="button" className="btn btn-outline order-cancel-button" disabled={cancelling !== null}
                  onClick={() => cancelOrder(order)}>
                  {cancelling === order._id ? 'Cancelling…' : 'Cancel order'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default MyOrders;
