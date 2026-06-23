# Food Ordering API Documentation

Base URL

```http
http://localhost:5050
```

---

## 1. Get Menu

### Request

```http
GET /menu
```

### Response

```json
[
  {
    "id": 1,
    "name": "Pizza",
    "description": "Cheese Pizza",
    "price": "399.00",
    "imageUrl": "https://picsum.photos/300/200?1"
  },
  {
    "id": 2,
    "name": "Burger",
    "description": "Chicken Burger",
    "price": "199.00",
    "imageUrl": "https://picsum.photos/300/200?2"
  }
]
```

---

## 2. Create Order

### Request

```http
POST /orders
```

### Body

```json
{
  "customerName": "Mukesh Gupta",
  "address": "Kolkata, West Bengal",
  "phoneNumber": "9876543210",
  "items": [
    {
      "menuItemId": 1,
      "quantity": 2
    },
    {
      "menuItemId": 2,
      "quantity": 1
    }
  ]
}
```

### Response

```json
{
  "id": 1,
  "customerName": "Mukesh Gupta",
  "address": "Kolkata, West Bengal",
  "phoneNumber": "9876543210",
  "status": "ORDER_RECEIVED",
  "totalAmount": 997,
  "items": [
    {
      "id": 1,
      "quantity": 2,
      "price": 399
    },
    {
      "id": 2,
      "quantity": 1,
      "price": 199
    }
  ],
  "createdAt": "2026-06-24T00:00:00.000Z"
}
```

---

## 3. Get All Orders

### Request

```http
GET /orders
```

### Response

```json
[
  {
    "id": 1,
    "customerName": "Mukesh Gupta",
    "status": "ORDER_RECEIVED",
    "totalAmount": 997,
    "createdAt": "2026-06-24T00:00:00.000Z"
  }
]
```

---

## 4. Get Order By ID

### Request

```http
GET /orders/1
```

### Response

```json
{
  "id": 1,
  "customerName": "Mukesh Gupta",
  "address": "Kolkata, West Bengal",
  "phoneNumber": "9876543210",
  "status": "ORDER_RECEIVED",
  "totalAmount": 997,
  "items": [
    {
      "id": 1,
      "quantity": 2,
      "price": 399
    },
    {
      "id": 2,
      "quantity": 1,
      "price": 199
    }
  ],
  "createdAt": "2026-06-24T00:00:00.000Z"
}
```

---

## 5. Update Order Status

### Request

```http
PATCH /orders/1/status
```

### Body

```json
{
  "status": "PREPARING"
}
```

### Available Status Values

```txt
ORDER_RECEIVED
PREPARING
OUT_FOR_DELIVERY
DELIVERED
```

### Response

```json
{
  "id": 1,
  "customerName": "Mukesh Gupta",
  "status": "PREPARING",
  "totalAmount": 997
}
```

---

## Validation Errors

### Invalid Menu Item

Request

```json
{
  "customerName": "Mukesh Gupta",
  "address": "Kolkata",
  "phoneNumber": "9876543210",
  "items": [
    {
      "menuItemId": 999,
      "quantity": 1
    }
  ]
}
```

Response

```json
{
  "statusCode": 404,
  "message": "Menu Item 999 not found",
  "error": "Not Found"
}
```

---

## Order Lifecycle

Orders automatically progress through the following statuses:

```txt
ORDER_RECEIVED
      ↓
PREPARING
      ↓
OUT_FOR_DELIVERY
      ↓
DELIVERED
```

### Automatic Updates

```txt
0 Seconds   → ORDER_RECEIVED
10 Seconds  → PREPARING
20 Seconds  → OUT_FOR_DELIVERY
30 Seconds  → DELIVERED
```

---

## WebSocket Events

### Connection

```js
const socket = io("http://localhost:5050");
```

### Listen For Order Updates

```js
socket.on("order-1", (data) => {
  console.log(data);
});
```

### Event Payload

```json
{
  "orderId": 1,
  "status": "PREPARING"
}
```
