let allOrders = [];

function showToast(text, isError) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.className = 'toast ' + (isError ? 'toast-error' : 'toast-ok');
    el.style.display = 'block';
    setTimeout(function () { el.style.display = 'none'; }, 3000);
}

function openModal(id) {
    document.getElementById(id).style.display = 'flex';
}
function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

document.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) {
        closeModal(e.target.getAttribute('data-close'));
    }
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    const p = function (n) { return n < 10 ? '0' + n : n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() +
        ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function formatDelivery(order) {
    if (order.delivery_type === 'by_time' && order.delivery_time) {
        return String(order.delivery_time).slice(0, 5);
    }
    return 'Как можно скорее (с 07:00 до 23:00)';
}

// Заказ уже доставлен?
function isOrderDelivered(order) {
    const now = new Date();
    const created = new Date(order.created_at);

    // Ко времени: дата заказа + время доставки
    if (order.delivery_type === 'by_time' && order.delivery_time) {
        const parts = String(order.delivery_time).slice(0, 5).split(':');
        const deliveryAt = new Date(created);
        deliveryAt.setHours(Number(parts[0]), Number(parts[1]) || 0, 0, 0);
        return deliveryAt <= now;
    }

    // «Как можно скорее»: через 1 час после оформления
    const hour = 60 * 60 * 1000;
    return (now.getTime() - created.getTime()) >= hour;
}

function composition(order) {
    const d = order.dishes || {};
    const names = [];
    ['soup', 'main', 'salad', 'drink', 'dessert'].forEach(function (cat) {
        if (d[cat] && d[cat].name) names.push(d[cat].name);
    });
    return names.join(', ') || '—';
}

function dishesHtml(order) {
    const d = order.dishes || {};
    const labels = {
        soup: 'Суп', main: 'Главное блюдо', salad: 'Салат',
        drink: 'Напиток', dessert: 'Десерт'
    };
    let html = '';
    Object.keys(labels).forEach(function (cat) {
        if (d[cat] && d[cat].name) {
            html += '<div class="view-row"><span>' + labels[cat] +
                '</span><span>' + d[cat].name + ' (' + d[cat].price + '₽)</span></div>';
        }
    });
    return html;
}

function renderTable() {
    const tbody = document.getElementById('orders-tbody');
    const table = document.getElementById('orders-table');
    const empty = document.getElementById('orders-empty');
    const loading = document.getElementById('orders-loading');

    if (loading) loading.style.display = 'none';

    if (!allOrders.length) {
        if (table) table.style.display = 'none';
        if (empty) empty.style.display = 'block';
        return;
    }

    if (empty) empty.style.display = 'none';
    if (table) table.style.display = 'table';
    tbody.innerHTML = '';

    const sorted = allOrders.slice().sort(function (a, b) {
        return new Date(b.created_at) - new Date(a.created_at);
    });

    sorted.forEach(function (order, i) {
        const canEdit = !isOrderDelivered(order);
        const editBtn = canEdit
            ? '<button type="button" class="icon-btn" data-action="edit" data-id="' + order.id + '">✏️</button>'
            : '<button type="button" class="icon-btn" disabled title="Заказ уже доставлен" style="opacity:0.4;cursor:not-allowed;">✏️</button>';

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + (i + 1) + '</td>' +
            '<td>' + formatDate(order.created_at) + '</td>' +
            '<td>' + composition(order) + '</td>' +
            '<td>' + (order.total || 0) + '₽</td>' +
            '<td>' + formatDelivery(order) + '</td>' +
            '<td class="actions">' +
                '<button type="button" class="icon-btn" data-action="view" data-id="' + order.id + '">👁</button> ' +
                editBtn + ' ' +
                '<button type="button" class="icon-btn" data-action="delete" data-id="' + order.id + '">🗑</button>' +
            '</td>';
        tbody.appendChild(tr);
    });
}

function showView(order) {
    document.getElementById('view-body').innerHTML =
        '<div class="view-row"><span>Дата</span><span>' + formatDate(order.created_at) + '</span></div>' +
        '<h4>Доставка</h4>' +
        '<div class="view-row"><span>Имя</span><span>' + (order.full_name || '—') + '</span></div>' +
        '<div class="view-row"><span>Адрес</span><span>' + (order.delivery_address || '—') + '</span></div>' +
        '<div class="view-row"><span>Время</span><span>' + formatDelivery(order) + '</span></div>' +
        '<div class="view-row"><span>Телефон</span><span>' + (order.phone || '—') + '</span></div>' +
        '<div class="view-row"><span>Email</span><span>' + (order.email || '—') + '</span></div>' +
        '<div class="view-row"><span>Комментарий</span><span>' + (order.comment || '—') + '</span></div>' +
        '<h4>Состав</h4>' + dishesHtml(order) +
        '<div class="view-row total"><span>Сумма</span><span>' + (order.total || 0) + '₽</span></div>';
    openModal('modal-view');
}

function showEdit(order) {
    if (isOrderDelivered(order)) {
        showToast('Заказ уже доставлен, редактирование недоступно', true);
        return;
    }

    document.getElementById('edit-id').value = order.id;
    document.getElementById('edit-created').textContent = formatDate(order.created_at);
    document.getElementById('edit-full_name').value = order.full_name || '';
    document.getElementById('edit-delivery_address').value = order.delivery_address || '';
    document.getElementById('edit-phone').value = order.phone || '';
    document.getElementById('edit-email').value = order.email || '';
    document.getElementById('edit-comment').value = order.comment || '';
    document.getElementById('edit-delivery_time').value =
        order.delivery_time ? String(order.delivery_time).slice(0, 5) : '';

    document.querySelectorAll('input[name="delivery_type"]').forEach(function (r) {
        r.checked = (r.value === (order.delivery_type || 'now'));
    });

    document.getElementById('edit-dishes').innerHTML = dishesHtml(order);
    document.getElementById('edit-total').textContent = 'Стоимость: ' + (order.total || 0) + '₽';
    openModal('modal-edit');
}

function showDelete(order) {
    document.getElementById('delete-id').value = order.id;
    openModal('modal-delete');
}

document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const order = allOrders.find(function (o) {
        return String(o.id) === String(btn.getAttribute('data-id'));
    });
    if (!order) return;

    const action = btn.getAttribute('data-action');
    if (action === 'view') showView(order);
    if (action === 'edit') showEdit(order);
    if (action === 'delete') showDelete(order);
});

document.getElementById('edit-form').addEventListener('submit', async function (e) {
    e.preventDefault();

    const id = document.getElementById('edit-id').value;
    const type = document.querySelector('input[name="delivery_type"]:checked').value;
    const time = document.getElementById('edit-delivery_time').value;

    if (type === 'by_time' && !time) {
        showToast('Укажите время доставки', true);
        return;
    }

    try {
        await updateOrder(id, {
            full_name: document.getElementById('edit-full_name').value.trim(),
            email: document.getElementById('edit-email').value.trim(),
            phone: document.getElementById('edit-phone').value.trim(),
            delivery_address: document.getElementById('edit-delivery_address').value.trim(),
            delivery_type: type,
            delivery_time: type === 'by_time' ? time : null,
            comment: document.getElementById('edit-comment').value.trim()
        });
        allOrders = await getOrders();
        closeModal('modal-edit');
        renderTable();
        showToast('Заказ изменён');
    } catch (err) {
        console.error(err);
        showToast(err.message || 'Ошибка сохранения', true);
    }
});

document.getElementById('delete-confirm').addEventListener('click', async function () {
    const id = document.getElementById('delete-id').value;
    try {
        await deleteOrder(id);
        allOrders = await getOrders();
        closeModal('modal-delete');
        renderTable();
        showToast('Заказ удалён');
    } catch (err) {
        console.error(err);
        showToast(err.message || 'Ошибка удаления', true);
    }
});

document.addEventListener('DOMContentLoaded', async function () {
    try {
        allOrders = await getOrders();
        renderTable();
    } catch (err) {
        console.error(err);
        const loading = document.getElementById('orders-loading');
        const errorBox = document.getElementById('orders-error');
        if (loading) loading.style.display = 'none';
        if (errorBox) {
            errorBox.style.display = 'block';
            errorBox.textContent = err.message || 'Не удалось загрузить заказы';
        }
    }
});