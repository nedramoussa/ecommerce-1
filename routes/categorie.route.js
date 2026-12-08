const express = require('express');
const mongoose = require('mongoose');
const Categorie = require('../models/categorie');
const SCategorie = require('../models/scategorie');
const { verifyToken, requireAdmin } = require('../middleware/verify-token');

const router = express.Router();
router.use(verifyToken);

router.get('/', async (req, res) => {
  try {
    const categories = await Categorie.find().sort({ _id: -1 });
    return res.status(200).json(categories);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const category = await Categorie.create(req.body);
    return res.status(201).json(category);
  } catch (error) {
    const status = error.name === 'ValidationError' || error.code === 11000 ? 400 : 500;
    return res.status(status).json({ message: error.message });
  }
});

router.put('/:categorieId', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.categorieId)) {
    return res.status(400).json({ message: 'Identifiant de catégorie invalide' });
  }
  try {
    const category = await Categorie.findByIdAndUpdate(
      req.params.categorieId,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!category) return res.status(404).json({ message: 'Catégorie introuvable' });
    return res.status(200).json(category);
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: error.message });
  }
});

router.delete('/:categorieId', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.categorieId)) {
    return res.status(400).json({ message: 'Identifiant de catégorie invalide' });
  }
  const hasSubcategories = await SCategorie.exists({ categorieID: req.params.categorieId });
  if (hasSubcategories) {
    return res.status(409).json({
      message: 'Cette catégorie contient des sous-catégories. Supprimez-les avant la catégorie.',
    });
  }
  const category = await Categorie.findByIdAndDelete(req.params.categorieId);
  if (!category) return res.status(404).json({ message: 'Catégorie introuvable' });
  return res.json({ message: 'categorie deleted successfully.' });
});

router.get('/:categorieId', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.categorieId)) {
    return res.status(400).json({ message: 'Identifiant de catégorie invalide' });
  }
  try {
    const category = await Categorie.findById(req.params.categorieId);
    if (!category) return res.status(404).json({ message: 'Catégorie introuvable' });
    return res.status(200).json(category);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
