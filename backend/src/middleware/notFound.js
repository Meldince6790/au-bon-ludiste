function notFound(_req, res) {
  res.status(404).json({ message: 'Ressource introuvable' });
}

module.exports = notFound;
