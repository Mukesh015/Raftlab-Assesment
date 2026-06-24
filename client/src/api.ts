export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5050';
export const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050';

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: string | number;
  imageUrl: string;
}

export interface OrderItemInput {
  menuItemId: number;
  quantity: number;
}

export interface CreateOrderPayload {
  customerName: string;
  address: string;
  phoneNumber: string;
  items: OrderItemInput[];
}

export interface OrderItem {
  id: number;
  menuItem: MenuItem;
  quantity: number;
  price: string | number;
}

export interface Order {
  id: number;
  customerName: string;
  address: string;
  phoneNumber: string;
  status: string;
  totalAmount: string | number;
  items: OrderItem[];
  createdAt: string;
}

// API methods
export async function fetchMenu(): Promise<MenuItem[]> {
  const res = await fetch(`${API_BASE}/menu`);
  if (!res.ok) throw new Error('Failed to fetch menu');
  return res.json();
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to place order');
  }
  return res.json();
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetch(`${API_BASE}/orders`);
  if (!res.ok) throw new Error('Failed to fetch orders');
  return res.json();
}

export async function fetchOrderDetails(id: number | string): Promise<Order> {
  const res = await fetch(`${API_BASE}/orders/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch details for order ${id}`);
  return res.json();
}

export async function updateOrderStatus(id: number | string, status: string): Promise<Order> {
  const res = await fetch(`${API_BASE}/orders/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to update order status');
  }
  return res.json();
}
