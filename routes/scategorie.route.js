const express = require('express');
const mongoose = require('mongoose');
const SCategorie = require('../models/scategorie');
const Article = require('../models/article');
const { verifyToken, requireAdmin } = require('../middleware/verify-token');

const router = express.Router();
router.use(verifyToken);

router.get('/', async (req, res) => {
  try {
    const scategories = await SCategorie.find().populate('categorieID').sort({ _id: -1 });
    return res.status(200).json(scategories);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get('/cat/:categorieID', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.categorieID)) {
    return res.status(400).json({ message: 'Identifiant de catégorie invalide' });
  }
  try {
    const scategories = await SCategorie.find({ categorieID: req.params.categorieID }).populate('categorieID');
    return res.status(200).json(scategories);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const scategorie = await SCategorie.create(req.body);
    await scategorie.populate('categorieID');
    return res.status(201).json(scategorie);
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: error.message });
  }
});

router.put('/:scategorieId', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.scategorieId)) {
    return res.status(400).json({ message: 'Identifiant de sous-catégorie invalide' });
  }
  try {
    const scategorie = await SCategorie.findByIdAndUpdate(
      req.params.scategorieId,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!scategorie) return res.status(404).json({ message: 'Sous-catégorie introuvable' });
    await scategorie.populate('categorieID');
    return res.status(200).json(scategorie);
  } catch (error) {
    const status = error.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: error.message });
  }
});

router.delete('/:scategorieId', requireAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.scategorieId)) {
    return res.status(400).json({ message: 'Identifiant de sous-catégorie invalide' });
  }
  const hasArticles = await Article.exists({ scategorieID: req.params.scategorieId });
  if (hasArticles) {
    return res.status(409).json({
      message: 'Cette sous-catégorie contient des articles. Supprimez-les avant la sous-catégorie.',
    });
  }
  const scategorie = await SCategorie.findByIdAndDelete(req.params.scategorieId);
  if (!scategorie) return res.status(404).json({ message: 'Sous-catégorie introuvable' });
  return res.json({ message: 'sous categorie deleted successfully.' });
});

router.get('/:scategorieId', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.scategorieId)) {
    return res.status(400).json({ message: 'Identifiant de sous-catégorie invalide' });
  }
  try {
    const scategorie = await SCategorie.findById(req.params.scategorieId).populate('categorieID');
    if (!scategorie) return res.status(404).json({ message: 'Sous-catégorie introuvable' });
    return res.status(200).json(scategorie);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
