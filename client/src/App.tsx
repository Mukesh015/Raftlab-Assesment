import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { io } from 'socket.io-client';
import {
  ShoppingBag,
  Search,
  Trash2,
  Plus,
  Minus,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  ChefHat,
  Truck,
  Package,
  LayoutDashboard,
  Utensils,
  AlertCircle,
  X,
  ArrowLeft,
  DollarSign
} from 'lucide-react';

import {
  SOCKET_URL,
  fetchMenu,
  createOrder,
  fetchOrders,
  fetchOrderDetails,
  updateOrderStatus
} from './api';
import type {
  MenuItem,
  Order,
  CreateOrderPayload
} from './api';

// Helper to translate status to display name and styles
const getStatusDetails = (status: string) => {
  switch (status) {
    case 'ORDER_RECEIVED':
      return { label: 'Order Received', progress: 15, color: '#3b82f6', icon: Package };
    case 'PREPARING':
      return { label: 'Preparing Food', progress: 50, color: '#f59e0b', icon: ChefHat };
    case 'OUT_FOR_DELIVERY':
      return { label: 'Out for Delivery', progress: 80, color: '#8b5cf6', icon: Truck };
    case 'DELIVERED':
      return { label: 'Delivered', progress: 100, color: '#10b981', icon: CheckCircle2 };
    default:
      return { label: 'Unknown', progress: 0, color: '#6b7280', icon: Package };
  }
};

function App() {
  // Navigation
  const [view, setView] = useState<'menu' | 'checkout' | 'tracking' | 'admin'>('menu');
  const [trackingOrderId, setTrackingOrderId] = useState<number | null>(null);

  // Cart
  const [cart, setCart] = useState<{ menuItem: MenuItem; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Menu items list
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'pizza' | 'burger' | 'pasta' | 'fries'>('all');

  // Checkout Form State
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [formErrors, setFormErrors] = useState<{ customerName?: string; address?: string; phoneNumber?: string }>({});
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Real-time tracking
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [loadingTracking, setLoadingTracking] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Admin Dashboard
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [selectedAdminOrder, setSelectedAdminOrder] = useState<Order | null>(null);

  // Fetch Menu on Load
  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      setLoadingMenu(true);
      setMenuError(null);
      const data = await fetchMenu();
      setMenuItems(data);
    } catch (err: any) {
      setMenuError(err.message || 'Failed to load menu items');
    } finally {
      setLoadingMenu(false);
    }
  };

  // Fetch orders when entering admin dashboard
  useEffect(() => {
    if (view === 'admin') {
      loadOrders();
    }
  }, [view]);

  const loadOrders = async () => {
    try {
      setLoadingOrders(true);
      setOrdersError(null);
      const data = await fetchOrders();
      setOrders(data);
    } catch (err: any) {
      setOrdersError(err.message || 'Failed to load orders');
    } finally {
      setLoadingOrders(false);
    }
  };

  // Fetch single order details when entering tracking view
  useEffect(() => {
    if (view === 'tracking' && trackingOrderId) {
      loadTrackingOrder(trackingOrderId);
    }
  }, [view, trackingOrderId]);

  const loadTrackingOrder = async (id: number) => {
    try {
      setLoadingTracking(true);
      setTrackingError(null);
      const data = await fetchOrderDetails(id);
      setTrackingOrder(data);
    } catch (err: any) {
      setTrackingError(err.message || 'Failed to load order details');
    } finally {
      setLoadingTracking(false);
    }
  };

  // Real-time WebSockets tracking
  useEffect(() => {
    if (view !== 'tracking' || !trackingOrderId) return;

    // Connect to backend Socket.io gateway
    console.log(`Connecting to WS for order-${trackingOrderId}...`);
    const socket = io(SOCKET_URL);

    // Listen for updates on the specific order channel
    socket.on(`order-${trackingOrderId}`, (data: { orderId: number; status: string }) => {
      console.log('Real-time order update received via WS:', data);
      setTrackingOrder((prev) => {
        if (!prev || prev.id !== data.orderId) return prev;
        return { ...prev, status: data.status };
      });
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return () => {
      console.log(`Disconnecting from WS for order-${trackingOrderId}`);
      socket.disconnect();
    };
  }, [view, trackingOrderId]);

  // Cart operations
  const addToCart = (menuItem: MenuItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.menuItem.id === menuItem.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.menuItem.id === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { menuItem, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: number, change: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.menuItem.id === itemId) {
            const newQty = item.quantity + change;
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const removeFromCart = (itemId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.menuItem.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + Number(item.menuItem.price) * item.quantity, 0);
  };

  const getCartItemsCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  // Checkout submission
  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    // Basic Validation
    const errors: { customerName?: string; address?: string; phoneNumber?: string } = {};
    if (!customerName.trim()) {
      errors.customerName = 'Customer name is required';
    } else if (customerName.length < 3) {
      errors.customerName = 'Name must be at least 3 characters';
    }

    if (!address.trim()) {
      errors.address = 'Delivery address is required';
    } else if (address.length < 5) {
      errors.address = 'Address must be at least 5 characters';
    }

    const phoneRegex = /^\+?[0-9\s-]{10,15}$/;
    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required';
    } else if (!phoneRegex.test(phoneNumber.replace(/\s+/g, ''))) {
      errors.phoneNumber = 'Please enter a valid 10-15 digit phone number';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});

    try {
      setPlacingOrder(true);
      const payload: CreateOrderPayload = {
        customerName,
        address,
        phoneNumber,
        items: cart.map((item) => ({
          menuItemId: item.menuItem.id,
          quantity: item.quantity
        }))
      };

      const newOrder = await createOrder(payload);
      clearCart();
      setCustomerName('');
      setAddress('');
      setPhoneNumber('');
      setTrackingOrderId(newOrder.id);
      setView('tracking');
    } catch (err: any) {
      setCheckoutError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  // Admin status update handler
  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      // Reload orders list
      loadOrders();
      // If we are currently tracking this order in detail, reload it too
      if (selectedAdminOrder && selectedAdminOrder.id === orderId) {
        const updatedDetails = await fetchOrderDetails(orderId);
        setSelectedAdminOrder(updatedDetails);
      }
      if (trackingOrderId === orderId) {
        loadTrackingOrder(orderId);
      }
    } catch (err: any) {
      alert(`Error updating order status: ${err.message}`);
    }
  };

  // Category mapping helper
  const getFilteredItems = () => {
    let items = menuItems;

    // Search filter
    if (searchTerm.trim() !== '') {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category tab filter
    if (selectedCategory !== 'all') {
      items = items.filter((item) => item.name.toLowerCase().includes(selectedCategory));
    }

    return items;
  };

  return (
    <>
      {/* Navigation Header */}
      <header className="nav-header">
        <a href="#menu" className="brand" onClick={() => setView('menu')}>
          <Utensils size={24} color="#ff5a1f" />
          <span>RaftBites</span>
        </a>
        <div className="nav-links">
          <button
            className={`nav-btn ${view === 'menu' ? 'active' : ''}`}
            onClick={() => setView('menu')}
          >
            <Utensils size={18} />
            Menu
          </button>
          {trackingOrderId && (
            <button
              className={`nav-btn ${view === 'tracking' ? 'active' : ''}`}
              onClick={() => setView('tracking')}
            >
              <Clock size={18} />
              Track Order
            </button>
          )}
          <button
            className={`nav-btn ${view === 'admin' ? 'active' : ''}`}
            onClick={() => setView('admin')}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>

          {view === 'menu' && (
            <button className="nav-cart-btn" onClick={() => setIsCartOpen(true)}>
              <ShoppingBag size={18} />
              <span>Cart</span>
              <span className="cart-badge">{getCartItemsCount()}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Body */}
      <main className="main-content">
        
        {/* VIEW 1: MENU CATALOG */}
        {view === 'menu' && (
          <>
            {/* Hero Section */}
            <section className="hero-section">
              <div className="hero-badge">
                <Clock size={14} />
                <span>Super Fast Delivery in 30 Mins</span>
              </div>
              <h1>
                Craving Delicious <span>Food?</span>
              </h1>
              <p className="hero-subtitle">
                Order your favorite pizzas, mouth-watering burgers, loaded fries, and more from RaftBites. High quality ingredients, made fresh daily.
              </p>
            </section>

            {/* Catalog Toolbar */}
            <div className="catalog-toolbar">
              <div className="search-wrapper">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search for dishes..."
                  className="search-input"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="filter-tabs">
                {(['all', 'pizza', 'burger', 'pasta', 'fries'] as const).map((category) => (
                  <button
                    key={category}
                    className={`filter-btn ${selectedCategory === category ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Rendering */}
            {loadingMenu ? (
              <div className="loader-wrapper">
                <div className="spinner"></div>
                <p>Loading the kitchen menu...</p>
              </div>
            ) : menuError ? (
              <div className="error-alert">
                <AlertCircle size={20} />
                <span>{menuError}</span>
              </div>
            ) : getFilteredItems().length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                <p>No food items match your filters.</p>
              </div>
            ) : (
              <div className="menu-grid">
                {getFilteredItems().map((item) => {
                  const isInCart = cart.some((c) => c.menuItem.id === item.id);
                  const cartQty = cart.find((c) => c.menuItem.id === item.id)?.quantity || 0;

                  return (
                    <div className="food-card" key={item.id}>
                      <div className="food-img-wrapper">
                        <img src={item.imageUrl} alt={item.name} className="food-img" />
                        <span className="food-card-badge">Top Rated</span>
                      </div>
                      <div className="food-info">
                        <h3 className="food-name">{item.name}</h3>
                        <p className="food-desc">{item.description}</p>
                        <div className="food-footer">
                          <span className="food-price">
                            ₹{item.price}
                          </span>
                          {isInCart ? (
                            <div className="quantity-picker">
                              <button className="qty-btn" onClick={() => updateQuantity(item.id, -1)}>
                                <Minus size={14} />
                              </button>
                              <span className="qty-number">{cartQty}</span>
                              <button className="qty-btn" onClick={() => updateQuantity(item.id, 1)}>
                                <Plus size={14} />
                              </button>
                            </div>
                          ) : (
                            <button className="add-to-cart-btn" onClick={() => addToCart(item)}>
                              <Plus size={16} />
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* VIEW 2: CHECKOUT VIEW */}
        {view === 'checkout' && (
          <section className="checkout-view">
            <button className="nav-btn" style={{ marginBottom: '1.5rem', paddingLeft: 0 }} onClick={() => setView('menu')}>
              <ArrowLeft size={16} /> Back to Menu
            </button>
            <h2 className="checkout-view-title">Delivery Details</h2>
            <p className="checkout-view-desc">Provide your information below to place your order. All orders are cash on delivery by default.</p>

            {checkoutError && (
              <div className="error-alert">
                <AlertCircle size={20} />
                <span>{checkoutError}</span>
              </div>
            )}

            <form onSubmit={handleCheckoutSubmit} className="checkout-form">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div className="form-input-wrapper">
                  <User size={18} className="form-input-icon" />
                  <input
                    type="text"
                    placeholder="Enter your name"
                    className={`form-input ${formErrors.customerName ? 'error' : ''}`}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                {formErrors.customerName && <span className="form-error">{formErrors.customerName}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Address</label>
                <div className="form-input-wrapper">
                  <MapPin size={18} className="form-input-icon" />
                  <input
                    type="text"
                    placeholder="Street address, apartment, flat no."
                    className={`form-input ${formErrors.address ? 'error' : ''}`}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                {formErrors.address && <span className="form-error">{formErrors.address}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <div className="form-input-wrapper">
                  <Phone size={18} className="form-input-icon" />
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    className={`form-input ${formErrors.phoneNumber ? 'error' : ''}`}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
                {formErrors.phoneNumber && <span className="form-error">{formErrors.phoneNumber}</span>}
              </div>

              <div className="cart-totals" style={{ marginTop: '1.5rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <h4 style={{ marginBottom: '0.75rem', fontWeight: 600 }}>Checkout Summary</h4>
                {cart.map((item) => (
                  <div key={item.menuItem.id} className="cart-row" style={{ fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                    <span>{item.menuItem.name} (x{item.quantity})</span>
                    <span>₹{(Number(item.menuItem.price) * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="cart-row total" style={{ marginTop: '0.5rem', fontSize: '1.1rem' }}>
                  <span>Grand Total</span>
                  <span>₹{getCartTotal().toFixed(2)}</span>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setView('menu')} disabled={placingOrder}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={placingOrder || cart.length === 0}>
                  {placingOrder ? (
                    <>
                      <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                      Placing Order...
                    </>
                  ) : (
                    <>
                      Place Cash Order (₹{getCartTotal().toFixed(2)})
                      <ChevronRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* VIEW 3: ORDER REALTIME TRACKING VIEW */}
        {view === 'tracking' && (
          <section className="tracking-view">
            <button className="nav-btn" style={{ width: 'fit-content', paddingLeft: 0 }} onClick={() => setView('menu')}>
              <ArrowLeft size={16} /> Back to Menu
            </button>

            {loadingTracking && !trackingOrder ? (
              <div className="loader-wrapper">
                <div className="spinner"></div>
                <p>Retrieving order details...</p>
              </div>
            ) : trackingError ? (
              <div className="error-alert">
                <AlertCircle size={20} />
                <span>{trackingError}</span>
              </div>
            ) : trackingOrder ? (
              <>
                <div className="tracking-card">
                  <div className="tracking-status-top">
                    <span className="order-number">Order #{trackingOrder.id}</span>
                    <h2 className="tracking-status-text">
                      {getStatusDetails(trackingOrder.status).label}
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                      {trackingOrder.status === 'DELIVERED' 
                        ? 'Your order has been delivered! Enjoy your meal.' 
                        : 'Your order status is syncing live over WebSockets.'}
                    </p>
                  </div>

                  {/* Connected Horizontal/Vertical Timeline */}
                  <div className="tracker-timeline">
                    {/* Progress Fill Background bar */}
                    <div 
                      className="timeline-progress-bar" 
                      style={{ 
                        width: window.innerWidth > 768 ? `${getStatusDetails(trackingOrder.status).progress}%` : '4px',
                        height: window.innerWidth > 768 ? '4px' : `${getStatusDetails(trackingOrder.status).progress}%`
                      }}
                    ></div>

                    {/* Step 1: Order Received */}
                    <div className={`timeline-step ${
                      trackingOrder.status === 'ORDER_RECEIVED' ? 'active' : ''
                    } ${
                      ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(trackingOrder.status) ? 'completed' : ''
                    }`}>
                      <div className="step-node">
                        {['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(trackingOrder.status) ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <Package size={18} />
                        )}
                        {trackingOrder.status === 'ORDER_RECEIVED' && <div className="pulse-ring"></div>}
                      </div>
                      <span className="step-label">Received</span>
                    </div>

                    {/* Step 2: Preparing */}
                    <div className={`timeline-step ${
                      trackingOrder.status === 'PREPARING' ? 'active' : ''
                    } ${
                      ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(trackingOrder.status) ? 'completed' : ''
                    }`}>
                      <div className="step-node">
                        {['OUT_FOR_DELIVERY', 'DELIVERED'].includes(trackingOrder.status) ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <ChefHat size={18} />
                        )}
                        {trackingOrder.status === 'PREPARING' && <div className="pulse-ring"></div>}
                      </div>
                      <span className="step-label">Preparing</span>
                    </div>

                    {/* Step 3: Out For Delivery */}
                    <div className={`timeline-step ${
                      trackingOrder.status === 'OUT_FOR_DELIVERY' ? 'active' : ''
                    } ${
                      trackingOrder.status === 'DELIVERED' ? 'completed' : ''
                    }`}>
                      <div className="step-node">
                        {trackingOrder.status === 'DELIVERED' ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <Truck size={18} />
                        )}
                        {trackingOrder.status === 'OUT_FOR_DELIVERY' && <div className="pulse-ring"></div>}
                      </div>
                      <span className="step-label">On The Way</span>
                    </div>

                    {/* Step 4: Delivered */}
                    <div className={`timeline-step ${
                      trackingOrder.status === 'DELIVERED' ? 'active completed' : ''
                    }`}>
                      <div className="step-node">
                        <CheckCircle2 size={18} />
                      </div>
                      <span className="step-label">Delivered</span>
                    </div>
                  </div>
                </div>

                {/* Detailed Invoice & Customer Info */}
                <div className="tracking-details-card">
                  <h3 className="details-title">Order Items</h3>
                  <div style={{ marginBottom: '1.5rem' }}>
                    {trackingOrder.items && trackingOrder.items.map((item) => (
                      <div key={item.id} className="details-item-row">
                        <div>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {item.menuItem?.name || `Menu Item #${item.id}`}
                          </span>
                          <span style={{ color: 'var(--text-secondary)', marginLeft: '0.5rem', fontSize: '0.85rem' }}>
                            (x{item.quantity})
                          </span>
                        </div>
                        <span style={{ fontWeight: 600 }}>
                          ₹{(Number(item.price) * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <h3 className="details-title">Delivery Details</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <User size={18} color="var(--text-secondary)" style={{ marginTop: '2px' }} />
                      <div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Customer</p>
                        <p style={{ fontWeight: 500 }}>{trackingOrder.customerName}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <MapPin size={18} color="var(--text-secondary)" style={{ marginTop: '2px' }} />
                      <div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Deliver To</p>
                        <p style={{ fontWeight: 500 }}>{trackingOrder.address}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <Phone size={18} color="var(--text-secondary)" style={{ marginTop: '2px' }} />
                      <div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Contact Phone</p>
                        <p style={{ fontWeight: 500 }}>{trackingOrder.phoneNumber}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                      <DollarSign size={18} color="var(--text-secondary)" style={{ marginTop: '2px' }} />
                      <div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Total Amount Paid (COD)</p>
                        <p style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--primary)' }}>₹{Number(trackingOrder.totalAmount).toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </section>
        )}

        {/* VIEW 4: ADMIN DASHBOARD VIEW */}
        {view === 'admin' && (
          <section className="admin-view">
            <div className="admin-header">
              <div className="admin-title-section">
                <h2>Operations Dashboard</h2>
                <p>Review customer food orders and manage state transitions manually.</p>
              </div>
              <button className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }} onClick={loadOrders}>
                Refresh Orders
              </button>
            </div>

            {loadingOrders && orders.length === 0 ? (
              <div className="loader-wrapper">
                <div className="spinner"></div>
                <p>Syncing kitchen board...</p>
              </div>
            ) : ordersError ? (
              <div className="error-alert">
                <AlertCircle size={20} />
                <span>{ordersError}</span>
              </div>
            ) : (
              <div className="admin-card">
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Address</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                            No orders placed yet.
                          </td>
                        </tr>
                      ) : (
                        orders.map((ord) => (
                          <tr key={ord.id}>
                            <td style={{ fontWeight: 700 }}>#{ord.id}</td>
                            <td>{ord.customerName}</td>
                            <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {ord.address}
                            </td>
                            <td style={{ fontWeight: 600 }}>₹{Number(ord.totalAmount).toFixed(2)}</td>
                            <td>
                              <span className={`status-pill ${ord.status}`}>
                                {getStatusDetails(ord.status).label}
                              </span>
                            </td>
                            <td>{new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <select
                                  className="admin-select"
                                  value={ord.status}
                                  onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                                >
                                  <option value="ORDER_RECEIVED">Received</option>
                                  <option value="PREPARING">Preparing</option>
                                  <option value="OUT_FOR_DELIVERY">On the Way</option>
                                  <option value="DELIVERED">Delivered</option>
                                </select>
                                <button
                                  className="action-btn"
                                  onClick={async () => {
                                    const details = await fetchOrderDetails(ord.id);
                                    setSelectedAdminOrder(details);
                                  }}
                                >
                                  View
                                </button>
                                <button
                                  className="action-btn"
                                  style={{ color: 'var(--primary)' }}
                                  onClick={() => {
                                    setTrackingOrderId(ord.id);
                                    setView('tracking');
                                  }}
                                >
                                  Track
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Admin Order Details Modal */}
            {selectedAdminOrder && (
              <div className="admin-modal-overlay" onClick={() => setSelectedAdminOrder(null)}>
                <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="admin-modal-header">
                    <h3 style={{ fontWeight: 700 }}>Order Detail #{selectedAdminOrder.id}</h3>
                    <button className="close-btn" onClick={() => setSelectedAdminOrder(null)}>
                      <X size={18} />
                    </button>
                  </div>
                  <div className="admin-modal-body">
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status</p>
                      <span className={`status-pill ${selectedAdminOrder.status}`} style={{ marginTop: '0.25rem' }}>
                        {getStatusDetails(selectedAdminOrder.status).label}
                      </span>
                    </div>

                    <div>
                      <h4 style={{ fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.95rem' }}>Customer Profile</h4>
                      <p style={{ fontSize: '0.9rem' }}><span style={{ color: 'var(--text-secondary)' }}>Name:</span> {selectedAdminOrder.customerName}</p>
                      <p style={{ fontSize: '0.9rem' }}><span style={{ color: 'var(--text-secondary)' }}>Phone:</span> {selectedAdminOrder.phoneNumber}</p>
                      <p style={{ fontSize: '0.9rem' }}><span style={{ color: 'var(--text-secondary)' }}>Address:</span> {selectedAdminOrder.address}</p>
                    </div>

                    <div>
                      <h4 style={{ fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.95rem' }}>Kitchen Items</h4>
                      {selectedAdminOrder.items && selectedAdminOrder.items.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', fontSize: '0.9rem', padding: '0.35rem 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <span>{item.menuItem?.name || `Item #${item.id}`} <strong style={{ color: 'var(--primary)' }}>x{item.quantity}</strong></span>
                          <span>₹{(Number(item.price) * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem', marginTop: '0.75rem', color: 'var(--primary)' }}>
                        <span>Total Paid</span>
                        <span>₹{Number(selectedAdminOrder.totalAmount).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="admin-modal-footer">
                    <button className="btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setSelectedAdminOrder(null)}>
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Cart Sidebar Drawer Overlay */}
      <div className={`cart-drawer-overlay ${isCartOpen ? 'open' : ''}`} onClick={() => setIsCartOpen(false)}>
        <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="cart-header">
            <div className="cart-title">
              <ShoppingBag size={20} color="var(--primary)" />
              <span>Shopping Cart ({getCartItemsCount()} items)</span>
            </div>
            <button className="close-btn" onClick={() => setIsCartOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <div className="cart-items-list">
            {cart.length === 0 ? (
              <div className="cart-empty">
                <ShoppingBag size={64} className="cart-empty-icon" />
                <p style={{ fontWeight: 600 }}>Your cart is empty</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Browse the menu and add items to satisfy your cravings.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div className="cart-item" key={item.menuItem.id}>
                  <img src={item.menuItem.imageUrl} alt={item.menuItem.name} className="cart-item-img" />
                  <div className="cart-item-details">
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span className="cart-item-name">{item.menuItem.name}</span>
                        <button className="cart-item-delete" onClick={() => removeFromCart(item.menuItem.id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>₹{item.menuItem.price} each</p>
                    </div>

                    <div className="cart-item-ctrl">
                      <div className="quantity-picker">
                        <button className="qty-btn" onClick={() => updateQuantity(item.menuItem.id, -1)}>
                          <Minus size={12} />
                        </button>
                        <span className="qty-number">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => updateQuantity(item.menuItem.id, 1)}>
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="cart-item-price">
                        ₹{(Number(item.menuItem.price) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="cart-footer">
              <div className="cart-totals">
                <div className="cart-row">
                  <span>Subtotal</span>
                  <span>₹{getCartTotal().toFixed(2)}</span>
                </div>
                <div className="cart-row">
                  <span>Delivery Charge</span>
                  <span style={{ color: 'var(--success)' }}>FREE</span>
                </div>
                <div className="cart-row total">
                  <span>Total Amount</span>
                  <span>₹{getCartTotal().toFixed(2)}</span>
                </div>
              </div>
              <button
                className="checkout-btn"
                onClick={() => {
                  setIsCartOpen(false);
                  setView('checkout');
                }}
              >
                Proceed to Checkout
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default App;
