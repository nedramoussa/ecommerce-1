const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Article = require('../models/article');
const Scategorie = require('../models/scategorie');
const { verifyToken, requireAdmin } = require('../middleware/verify-token');

router.use(verifyToken);

router.get('/', async (req, res) => {
  try {
    const articles = await Article.find().populate('scategorieID').sort({ _id: -1 });
    res.status(200).json(articles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/pagination', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 5));
  try {
    const articlesTot = await Article.countDocuments();
    const articles = await Article.find()
      .populate('scategorieID')
      .sort({ _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.status(200).json({ articles, tot: articlesTot });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/marques', async (req, res) => {
  try {
    const marques = await Article.distinct('marque');
    res.status(200).json(marques.filter(Boolean).sort((a, b) => a.localeCompare(b)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/ref/:reference', async (req, res) => {
  try {
    const art = await Article.findOne({ reference: req.params.reference }).populate('scategorieID');
    if (!art) return res.status(404).json({ message: 'Aucun article avec cette référence' });
    return res.status(200).json(art);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get('/scat/:scategorieID', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.scategorieID)) {
    return res.status(400).json({ message: 'Identifiant de sous-catégorie invalide' });
  }
  try {
    const art = await Article.find({ scategorieID: req.params.scategorieID }).populate('scategorieID');
    return res.status(200).json(art);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get('/cat/:categorieID', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.categorieID)) {
    return res.status(400).json({ message: 'Identifiant de catégorie invalide' });
  }
  try {
    const sousCategories = await Scategorie.find({ categorieID: req.params.categorieID }).select('_id');
    const sousCategorieIDs = sousCategories.map((item) => item._id);
    const articles = await Article.find({ scategorieID: { $in: sousCategorieIDs } }).populate('scategorieID');
    return res.status(200).json(articles);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// créer un nouvel article
router.post('/', requireAdmin, async (req, res) => {
const nouvarticle = new Article(req.body)
try {
await nouvarticle.save();
const savedArticle = await Article.findById(nouvarticle._id).populate('scategorieID');
res.status(201).json(savedArticle);
} catch (error) {
res.status(error.name === 'ValidationError' ? 400 : 500).json({ message: error.message });
}
});

// chercher un article
router.get('/:articleId',async(req, res)=>{
try {
if (!mongoose.isValidObjectId(req.params.articleId)) {
  return res.status(400).json({ message: 'Identifiant d’article invalide' });
}
const art = await Article.findById(req.params.articleId).populate('scategorieID');
if (!art) return res.status(404).json({ message: 'Article introuvable' });
res.status(200).json(art);
} catch (error) {
res.status(500).json({ message: error.message });
}
});

// modifier un article
router.put('/:articleId', requireAdmin, async (req, res)=> {
try {
if (!mongoose.isValidObjectId(req.params.articleId)) {
  return res.status(400).json({ message: 'Identifiant d’article invalide' });
}
const art = await Article.findByIdAndUpdate(
req.params.articleId,
{ $set: req.body },
{ new: true, runValidators: true }
);
if (!art) return res.status(404).json({ message: 'Article introuvable' });
const article = await Article.findById(art._id).populate('scategorieID');
res.status(200).json(article);
} catch (error) {
res.status(error.name === 'ValidationError' ? 400 : 500).json({ message: error.message });
}
});

// Supprimer un article
router.delete('/:articleId', requireAdmin, async (req, res)=> {
const id = req.params.articleId;
if (!mongoose.isValidObjectId(id)) {
  return res.status(400).json({ message: 'Identifiant d’article invalide' });
}
const article = await Article.findByIdAndDelete(id);
if (!article) return res.status(404).json({ message: 'Article introuvable' });
res.json({ message: "article deleted successfully." });
});
module.exports = router;