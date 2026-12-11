import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../../config';

export default function DeliveryCheckout({ cart, total, onComplete, onBusy, onPriceChange }) {
  const checkoutId = useRef(sessionStorage.getItem('nova_checkout_id'));
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function placeOrder(event) {
    event.preventDefault();
    if (submitting.current) return;
    const delivery = Object.fromEntries(new FormData(event.currentTarget));
    checkoutId.current ??= Array.from(crypto.getRandomValues(new Uint8Array(12)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('nova_checkout_id', checkoutId.current);
    submitting.current = true;
    setBusy(true);
    onBusy(true);
    setError(null);
    try {
      const { data } = await axios.post(`${API_URL}/api/orders`, {
        checkoutId: checkoutId.current,
        orderItems: cart.map(item => ({ product: item._id })),
        paymentMethod: 'cash_on_delivery',
        expectedTotal: total,
        delivery,
      });
      if (typeof data?._id !== 'string' || typeof data.totalPrice !== 'number') {
        throw new Error('Invalid order confirmation');
      }
      onComplete(data);
    } catch (requestError) {
      const updatedItems = requestError.response?.data?.items;
      if (requestError.response?.status === 409 && Array.isArray(updatedItems)) onPriceChange(updatedItems);
      setError({
        auth: requestError.response?.status === 401,
        message: requestError.response?.data?.message || 'Could not reach checkout. Please try again.',
      });
    } finally {
      submitting.current = false;
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <form className="delivery-checkout" onSubmit={placeOrder}>
      <fieldset disabled={busy}>
        <legend>Delivery details</legend>
        <label>Full name<input name="fullName" autoComplete="shipping name" required minLength={2} maxLength={100} /></label>
        <label>Phone number<input name="phone" type="tel" autoComplete="shipping tel" placeholder="03XX XXXXXXX" required maxLength={24} /></label>
        <label>Email (optional)<input name="email" type="email" autoComplete="shipping email" maxLength={254} /></label>
        <label>Postal code<input name="postalCode" autoComplete="shipping postal-code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
        <label>Full address<textarea name="address" autoComplete="shipping street-address" placeholder="House, street, area and city" rows={3} minLength={10} maxLength={500} required /></label>
        <div className="delivery-payment"><strong>Cash on delivery</strong><span>Pay when your order arrives.</span></div>
        <div className="subtotal-row"><span>Total</span><strong>Rs. {total.toFixed(2)}</strong></div>
        {error && <p role="alert">{error.auth
          ? <>Please <Link to="/login?returnTo=checkout">sign in</Link> to submit your order. Your cart is saved.</>
          : error.message}</p>}
        <p className="order-return-notice">Delivery charges apply when you return an order.</p>
        <button className="btn btn-dark checkout-btn" type="submit">{busy ? 'Placing order…' : 'Place order'}</button>
      </fieldset>
    </form>
  );
}
