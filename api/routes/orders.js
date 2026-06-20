const express = require('express');
const router = express.Router();
const db = require('../database/adapter');

// POST /api/orders -> { customer_name, phone, address, city, notes, items: [{product_id, name, size, qty, price}] }
router.post('/', async (req, res) => {
  try {
    const { customer_name, phone, address, city, notes, items, payment_method } = req.body;
    if (!customer_name || !phone || !address || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Name, phone, address and at least one item are required.' });
    }

    // Validate stock & compute subtotal server-side (never trust client price)
    let subtotal = 0;
    const verifiedItems = [];
    for (const item of items) {
      const product = await db.getProductById(item.product_id);
      if (!product) return res.status(400).json({ error: `Product ${item.product_id} not found.` });
      if (product.stock < item.qty) {
        return res.status(400).json({ error: `"${product.name}" only has ${product.stock} in stock.` });
      }
      const unitPrice = product.discount_price || product.price;
      subtotal += unitPrice * item.qty;
      verifiedItems.push({ product_id: product.id, name: product.name, size: item.size || '', qty: item.qty, price: unitPrice });
    }

    const order = await db.createOrder({
      customer_name, phone, address, city, notes,
      items: verifiedItems, subtotal,
      payment_method: payment_method || 'cod'
    });

    // Decrease stock for each ordered item
    for (const item of verifiedItems) {
      await db.decreaseStock(item.product_id, item.qty);
    }

    res.status(201).json({ message: 'Order placed successfully!', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to place order.' });
  }
});

module.exports = router;
