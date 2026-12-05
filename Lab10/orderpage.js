function updateOrderSummary() {
    const totalEl = document.getElementById('total-cost');
    let total = 0;

    orderCategories.forEach(function (cat) {
        const el = document.getElementById('selected-' + cat);
        if (!el) return;

        if (selected[cat] && selected[cat].name) {
            el.textContent = selected[cat].name + ' ' + selected[cat].price + '₽';
            total += Number(selected[cat].price) || 0;
        } else {
            el.textContent = emptyMessages[cat];
        }
    });

    if (totalEl) totalEl.textContent = total + '₽';
}

function renderOrderPage() {
    loadSelectedFromStorage();

    const container = document.getElementById('order-dishes');
    const emptyMsg = document.getElementById('empty-order-message');
    if (!container) return;

    container.innerHTML = '';
    let hasAny = false;

    orderCategories.forEach(function (cat) {
        const dish = selected[cat];
        if (!dish || !dish.keyword) return;

        hasAny = true;
        const card = createDishCard(dish);
        const btn = card.querySelector('button');
        btn.textContent = 'Удалить';
        btn.addEventListener('click', function () {
            selected[cat] = null;
            saveSelectedToStorage();
            renderOrderPage();
        });
        container.appendChild(card);
    });

    if (emptyMsg) emptyMsg.style.display = hasAny ? 'none' : 'block';
    updateOrderSummary();
}

document.addEventListener('DOMContentLoaded', function () {
    setTimeout(renderOrderPage, 100);

    const form = document.getElementById('order-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        const error = getErrorMessage();
        if (error) {
            showNotification(error);
            return;
        }

        const dishes = {};
        let total = 0;
        orderCategories.forEach(function (cat) {
            if (selected[cat]) {
                dishes[cat] = {
                    keyword: selected[cat].keyword,
                    name: selected[cat].name,
                    price: selected[cat].price
                };
                total += Number(selected[cat].price) || 0;
            }
        });

        const formData = new FormData(form);
        const deliveryType = formData.get('delivery_type');

        try {
            await createOrder({
                full_name: formData.get('full_name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                delivery_address: formData.get('delivery_address'),
                delivery_type: deliveryType,
                delivery_time: deliveryType === 'by_time' ? formData.get('delivery_time') : null,
                comment: formData.get('comment') || '',
                dishes: dishes,
                total: total
            });

            localStorage.removeItem('selectedDishes');
            alert('Заказ оформлен!');
            window.location.href = 'allorders.html';
        } catch (err) {
            console.error(err);
            alert('Не удалось оформить заказ: ' + (err.message || 'ошибка'));
        }
    });
});