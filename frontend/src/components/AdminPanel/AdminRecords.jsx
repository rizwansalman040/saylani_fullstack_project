import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';

const statuses = ['Pending', 'Under review', 'On the way', 'Delivered', 'Cancelled'];
const currency = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR' });
const date = new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium' });

export default function AdminRecords({ type }) {
  const isOrders = type === 'orders';
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [records, setRecords] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const selected = records.find(record => record._id === selectedId);

  useEffect(() => {
    const controller = new AbortController();
    const path = isOrders ? 'orders/all' : 'users';
    axios.get(`${API_URL}/api/${path}`, {
      params: { page, limit: 25 },
      signal: controller.signal,
    }).then(({ data, headers }) => {
      setRecords(data);
      setHasMore(headers['x-has-more'] === 'true');
      setLoading(false);
    }).catch(error => {
      if (controller.signal.aborted) return;
      setLoadError(error.response?.data?.message || 'Could not load records.');
      setLoading(false);
    });
    return () => controller.abort();
  }, [isOrders, page, attempt]);

  function loadPage(nextPage) {
    setLoading(true);
    setLoadError('');
    setActionError('');
    setSelectedId(null);
    if (nextPage === page) setAttempt(value => value + 1);
    else setPage(nextPage);
  }

  async function changeStatus(status) {
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const { data } = await axios.patch(`${API_URL}/api/orders/${selected._id}/status`, { status });
      setRecords(current => current.map(order => order._id === selected._id ? { ...order, status: data.status } : order));
      setNotice('Order status updated.');
    } catch (error) {
      setActionError(error.response?.data?.message || 'Could not update the order status.');
    } finally {
      setBusy(false);
    }
  }

  async function removeCustomer(customer) {
    if (!window.confirm(`Delete ${customer.username}'s account? Their orders will be kept.`)) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await axios.delete(`${API_URL}/api/users/${customer._id}`);
      setNotice(`${customer.username} was deleted.`);
      loadPage(records.length === 1 ? Math.max(1, page - 1) : page);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Could not remove the customer.');
    } finally {
      setBusy(false);
    }
  }

  async function changeCustomerStatus(customer, accountStatus) {
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const { data } = await axios.patch(`${API_URL}/api/users/${customer._id}/status`, { accountStatus });
      if (data?._id !== customer._id || !data.accountStatus) throw new Error('Invalid customer response');
      setRecords(current => current.map(user => user._id === data._id ? data : user));
      setNotice(`${customer.username} is now ${data.accountStatus}.`);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Could not update the customer account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={selected ? 'admin-records admin-records-split' : 'admin-records'}>
      <div className="admin-surface">
        <h3>{isOrders ? 'Orders' : 'Customers'}</h3>
        {notice && <p role="status">{notice}</p>}
        {actionError && <p role="alert">{actionError}</p>}
        {loading ? <p role="status">Loading {type}…</p> : loadError ? (
          <p role="alert">{loadError} <button type="button" onClick={() => loadPage(page)}>Retry</button></p>
        ) : records.length ? (
          <div className="admin-table-scroll">
            <table>
              <thead>
                {isOrders ? <tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th><th>Date</th></tr>
                  : <tr><th>Customer</th><th>Joined</th><th>Status</th><th>Actions</th></tr>}
              </thead>
              <tbody>
                {records.map(record => (
                  <tr key={record._id} className={record._id === selectedId ? 'admin-selected' : undefined}>
                    {isOrders ? <>
                      <td><button type="button" disabled={busy} aria-pressed={record._id === selectedId}
                        onClick={() => { setSelectedId(record._id); setNotice(''); setActionError(''); }}>
                        #{record._id.slice(-8).toUpperCase()}
                      </button></td>
                      <td>{record.delivery?.fullName || record.user?.username || record.customerName || 'Removed customer'}</td>
                      <td><span className="admin-status" data-status={record.status}>{record.status}</span></td>
                      <td>{currency.format(record.totalPrice)}</td>
                      <td>{date.format(new Date(record.createdAt))}</td>
                    </> : <>
                      <td>{record.username}</td>
                      <td>{date.format(new Date(record.createdAt))}</td>
                      <td><span className="admin-status customer-status" data-status={record.accountStatus ?? 'approved'}>{record.accountStatus ?? 'approved'}</span></td>
                      <td>
                        <div className="admin-order-actions">
                          {(record.accountStatus === 'pending' || record.accountStatus === 'blocked') && (
                            <button type="button" disabled={busy} onClick={() => changeCustomerStatus(record, 'approved')}>
                              {record.accountStatus === 'blocked' ? 'Unblock' : 'Approve'}
                            </button>
                          )}
                          {record.accountStatus !== 'blocked' && (
                            <button type="button" disabled={busy} onClick={() => changeCustomerStatus(record, 'blocked')}>Block</button>
                          )}
                          <button type="button" className="admin-remove" disabled={busy} onClick={() => removeCustomer(record)}>Delete</button>
                        </div>
                      </td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>No {type} found.</p>}
        <div className="admin-pagination">
          <button type="button" disabled={page === 1 || loading || busy} onClick={() => loadPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button type="button" disabled={!hasMore || loading || busy || Boolean(loadError)} onClick={() => loadPage(page + 1)}>Next</button>
        </div>
      </div>
      {selected && (
        <aside className="admin-surface admin-order-detail" aria-label="Order details">
          <div className="admin-detail-heading">
            <h3>Order #{selected._id.slice(-8).toUpperCase()}</h3>
            <button type="button" disabled={busy} onClick={() => setSelectedId(null)}>Close</button>
          </div>
          <label>Order status
            <select value={selected.status} disabled={busy || Boolean(selected.cancelledByCustomerAt)} onChange={event => changeStatus(event.target.value)}>
              {statuses.map(status => <option key={status}>{status}</option>)}
            </select>
          </label>
          {(selected.status === 'Pending' || selected.status === 'Under review') && (
            <div className="admin-order-actions">
              {selected.status === 'Pending' && <button disabled={busy} type="button" onClick={() => changeStatus('Under review')}>Under review</button>}
              <button disabled={busy} type="button" onClick={() => changeStatus('On the way')}>On the way</button>
            </div>
          )}
          {selected.cancelledByCustomerAt && <p>Cancelled by the customer.</p>}
          <div>
            <h4>Delivery details</h4>
            {selected.delivery ? <address>
              <strong>{selected.delivery.fullName}</strong><br />
              <a href={`tel:${selected.delivery.phone}`}>{selected.delivery.phone}</a><br />
              {selected.delivery.email && <><a href={`mailto:${selected.delivery.email}`}>{selected.delivery.email}</a><br /></>}
              <span className="admin-address">{selected.delivery.address}</span><br />
              {selected.delivery.postalCode}
            </address> : <p>Delivery details unavailable.</p>}
          </div>
          <div>
            <h4>Payment method</h4>
            <p>{selected.paymentMethod === 'cash_on_delivery' ? 'Cash on delivery' : 'Unavailable'}</p>
          </div>
          <div>
            <h4>Items</h4>
            <ul>{selected.orderItems.map((item, index) => (
              <li key={item._id || index}><span>{item.name}</span><span>{currency.format(item.price)}</span></li>
            ))}</ul>
          </div>
          <div className="subtotal-row"><strong>Total</strong><strong>{currency.format(selected.totalPrice)}</strong></div>
        </aside>
      )}
    </section>
  );
}
