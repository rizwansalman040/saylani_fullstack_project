import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function OrderConfirmation({ order }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="order-confirmation" aria-labelledby="order-confirmation-title">
      <h2 id="order-confirmation-title">Order submitted</h2>
      <p>Status: Applied</p>
      <p>Pay Rs. {order.totalPrice.toFixed(2)} on delivery.</p>
      <div className="order-confirmation-actions">
        <Link to="/orders" className="btn btn-dark">My Orders</Link>
        <form method="dialog"><button className="btn btn-outline">Continue shopping</button></form>
      </div>
    </dialog>
  );
}
