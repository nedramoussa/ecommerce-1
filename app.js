const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { verifyToken, requireAdmin } = require('./middleware/verify-token');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const DATABASE_URL = process.env.DATABASE || process.env.databaselocal;
const ALLOWED_ORIGINS = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

// Middlewares
app.use(cors({
  origin: ALLOWED_ORIGINS,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));
app.use(express.json({ limit: '1mb' }));

// Routes des catégories
const categorieRouter = require('./routes/categorie.route');
app.use('/api/categories', categorieRouter);

// Routes des sous-catégories
const scategorieRouter = require('./routes/scategorie.route');
app.use('/api/scategories', scategorieRouter);

// Routes des utilisateurs
const userRouter = require('./routes/user.route');
app.use('/api/users', userRouter);

// Routes des articles
const articleRouter = require('./routes/article.route');
app.use('/api/articles', articleRouter);

// Connexion à MongoDB
mongoose.connect(DATABASE_URL)
    .then(() => {
        console.log('DataBase Successfully Connected');
    })
    .catch(err => {
        console.error('Unable to connect to database', err);
    });

// Route de test
app.get('/', (req, res) => {
    res.json({ success: true, message: 'eCommerce API is running' });
});

// MCP server
app.all('/mcp', verifyToken, requireAdmin, async (req, res) => {
  const server = new McpServer(
    { name: 'ecommerce-catalogue', version: '1.0.0' },
    { capabilities: { logging: {} } }
  );

  const accessToken = req.get('Authorization');
  require('./mcp-server/tools/categorie.tools')(server, accessToken);
  require('./mcp-server/tools/scategorie.tools')(server, accessToken);
  require('./mcp-server/tools/article.tools')(server, accessToken);
  require('./mcp-server/tools/catalogue.tools')(server, accessToken);

  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('MCP request failed:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'MCP request failed' });
    }
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error',
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
  });
}

module.exports = app;

