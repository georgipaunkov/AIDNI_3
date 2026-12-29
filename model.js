/* Browser-local demonstration; production model is Laravel/MySQL, as specified in DZ1/DZ2. */
(function (root) {
    'use strict';
    const products = [
        { id: 1, name: 'Pulse K75 механичка тастатура', category: 'Тастатури', price: 4590, stock: 12, spec: 'USB-C · TKL · RGB · механичка', icon: '⌨', pos: '0% 0%' },
        { id: 2, name: 'Aero M2 безжичен глушец', category: 'Глувци', price: 2490, stock: 18, spec: '2.4 GHz · 16.000 DPI · USB', icon: '🖱', pos: '50% 0%' },
        { id: 3, name: 'Nova H7 gaming слушалки', category: 'Аудио', price: 3290, stock: 9, spec: '3.5 mm · микрофон · 50 mm', icon: '🎧', pos: '100% 0%' },
        { id: 4, name: 'Vision 27 QHD монитор', category: 'Монитори', price: 14990, stock: 5, spec: '27″ · 1440p · 165 Hz', icon: '🖥', pos: '0% 100%' },
        { id: 5, name: 'Link USB-C 4-портен хаб', category: 'Додатоци', price: 1490, stock: 0, spec: 'USB-C · 4× USB-A · 5 Gbps', icon: '🔌', pos: '50% 100%' },
        { id: 6, name: 'Glide XL подлога за глушец', category: 'Додатоци', price: 790, stock: 25, spec: '900 × 400 mm · текстил', icon: '▰', pos: '100% 100%' }
    ];
    const rules = [
        [1, 2, 'Комплементарен', 'Безжичен глушец за комплетно работно место.'],
        [1, 5, 'Компатибилен', 'USB-C хаб за дополнителни приклучоци.'],
        [1, 6, 'Комплементарен', 'XL подлога за тастатура и глушец.'],
        [2, 6, 'Компатибилен', 'Подлога со површина прилагодена за оптички сензор.'],
        [2, 1, 'Комплементарен', 'Механичка тастатура за комплет.'],
        [3, 4, 'Комплементарен', 'QHD монитор за gaming поставка.'],
        [4, 3, 'Комплементарен', 'Слушалки со микрофон за gaming.'],
        [4, 1, 'Комплементарен', 'Тастатура за комплетно работно место.'],
        [6, 2, 'Компатибилен', 'Глушец за XL подлога.']
    ].map(([source, target, type, reason]) => ({ source, target, type, reason }));
    const initial = () => ({ cart: {}, inventory: Object.fromEntries(products.map(p => [p.id, p.stock])), user: false, orders: [], events: [], delivery: null, payment: 'card' });
    const byId = id => products.find(p => p.id === Number(id));
    const qty = (s, id) => s.cart[id]?.qty || 0;
    const cartItems = s => Object.entries(s.cart).map(([id, v]) => ({ product: byId(id), qty: v.qty, recommended: v.recommended || 0 })).filter(x => x.product && x.qty > 0);
    const total = s => cartItems(s).reduce((n, x) => n + x.product.price * x.qty, 0);
    const count = s => cartItems(s).reduce((n, x) => n + x.qty, 0);
    const available = (s, id) => Math.max(0, (s.inventory[id] || 0) - qty(s, id));
    function recommendations(s) { let seen = new Set(Object.keys(s.cart).map(Number)); return rules.filter(r => qty(s, r.source) > 0 && !seen.has(r.target) && available(s, r.target) > 0).filter(r => { if (seen.has(r.target)) return false; seen.add(r.target); return true }).map(r => ({ ...r, product: byId(r.target), sourceProduct: byId(r.source) })); }
    function add(s, id, fromRec = false) { id = Number(id); if (!byId(id) || available(s, id) < 1) return false; let v = s.cart[id] || { qty: 0, recommended: 0 }; v.qty++; if (fromRec) { v.recommended++; event(s, 'recommendation_add', id) } s.cart[id] = v; return true }
    function remove(s, id, all = false) { const v = s.cart[id]; if (!v) return; if (all || v.qty === 1) delete s.cart[id]; else { v.qty--; v.recommended = Math.min(v.qty, v.recommended || 0) } }
    function event(s, type, id) { s.events.push({ type, id, time: new Date().toISOString() }) }
    const deliveryCost = s => s.delivery?.method === 'express' ? 250 : 150;
    function validate(s) { return count(s) > 0 && cartItems(s).every(x => x.qty <= s.inventory[x.product.id]) }
    function placeOrder(s) { if (!s.user || !s.delivery || !validate(s)) return null; const items = cartItems(s).map(({ product, qty, recommended }) => ({ id: product.id, name: product.name, price: product.price, qty, recommended })); const o = { id: 'PTS-' + String(s.orders.length + 1).padStart(4, '0'), date: new Date().toISOString(), items, subtotal: total(s), shipping: deliveryCost(s), total: total(s) + deliveryCost(s), payment: s.payment, paymentStatus: 'paid', shipmentStatus: 'created', tracking: null, delivery: { ...s.delivery } }; items.forEach(x => s.inventory[x.id] -= x.qty); s.orders.unshift(o); s.cart = {}; s.delivery = null; return o }
    function nextShipment(o) { const states = ['created', 'shipped', 'in_transit', 'delivered']; const i = states.indexOf(o.shipmentStatus); if (i < 0 || i === 3) return false; o.shipmentStatus = states[i + 1]; if (o.shipmentStatus === 'shipped') o.tracking = 'MK-' + o.id.slice(4) + '-DEMO'; return true }
    function report(s) { let sales = s.orders.reduce((n, o) => n + o.subtotal, 0), recSales = s.orders.reduce((n, o) => n + o.items.reduce((a, i) => a + i.price * (i.recommended || 0), 0), 0), shown = s.events.filter(e => e.type === 'recommendation_view').length, added = s.events.filter(e => e.type === 'recommendation_add').length; return { sales, aov: s.orders.length ? sales / s.orders.length : 0, recSales, shown, added, rate: shown ? added / shown : 0, orders: s.orders.length, lowStock: products.filter(p => s.inventory[p.id] <= 3), delivered: s.orders.filter(o => o.shipmentStatus === 'delivered').length } }
    const api = { products, rules, initial, byId, qty, cartItems, total, count, available, recommendations, add, remove, event, deliveryCost, validate, placeOrder, nextShipment, report };
    if (typeof module !== 'undefined') module.exports = api; else root.PTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
