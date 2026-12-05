// MockAPI — заказы
const API_BASE = 'https://6b129e0d346a7b14ea754083.mockapi.io';

async function request(path, options) {
    options = options || {};
    const response = await fetch(API_BASE + path, {
        method: options.method || 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
        throw new Error('Ошибка сервера: ' + response.status);
    }

    if (response.status === 204 || options.method === 'DELETE') {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

function getOrders() {
    return request('/orders');
}

function createOrder(data) {
    const order = {
        created_at: new Date().toISOString(),
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        delivery_address: data.delivery_address,
        delivery_type: data.delivery_type,
        delivery_time: data.delivery_time || null,
        comment: data.comment || '',
        dishes: data.dishes,
        total: data.total
    };
    return request('/orders', { method: 'POST', body: order });
}

function updateOrder(id, data) {
    const body = {
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        delivery_address: data.delivery_address,
        delivery_type: data.delivery_type,
        delivery_time: data.delivery_time || null,
        comment: data.comment || ''
    };
    return request('/orders/' + id, { method: 'PUT', body: body });
}

function deleteOrder(id) {
    return request('/orders/' + id, { method: 'DELETE' });
}