const express = require('express');
const router = express.Router();
const db = require('../database/adapter');

// GET /api/reviews/:productId  -> approved reviews only
router.get('/:productId', async (req, res) => {
  try {
    const reviews = await db.getReviewsByProduct(req.params.productId, true);
    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// POST /api/reviews  -> { product_id, name, rating, comment }
router.post('/', async (req, res) => {
  try {
    const { product_id, name, rating, comment } = req.body;
    if (!product_id || !name || !rating) {
      return res.status(400).json({ error: 'product_id, name and rating are required.' });
    }
    const ratingNum = Number(rating);
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }
    const review = await db.addReview({ product_id, name: name.trim().slice(0, 120), rating: ratingNum, comment: (comment || '').trim().slice(0, 1000) });
    res.status(201).json({ message: 'Thanks! Your review will appear once approved by the store.', review });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

module.exports = router;
