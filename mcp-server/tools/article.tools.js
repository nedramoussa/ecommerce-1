// ============================================================
// Tools des articles
// Service web utilisé : /api/articles (routes/article.route.js)
// ============================================================
const { z } = require("zod");
// Adresse de l'API Express
const API_URL = `${process.env.API_URL}/articles`;
function articleTools(server, accessToken) {
const apiFetch = (url, options = {}) => fetch(url, {
...options,
headers: { ...options.headers, Authorization: accessToken },
});
// 1. Afficher la liste des articles
server.registerTool(
"list_articles",
{
description: "Afficher la liste de tous les articles",
inputSchema: {},
},
async () => {
const response = await apiFetch(API_URL);
const articles = await response.json();
return { content: [{ type: "text", text: JSON.stringify(articles) }] };
}
);
// 2. Chercher un article par son id
server.registerTool(
"get_article",
{
description: "Chercher un article par son id",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`);
const article = await response.json();
return { content: [{ type: "text", text: JSON.stringify(article) }] };
}
);
// 3. Créer un nouvel article
server.registerTool(
"create_article",
{
description: "Créer un nouvel article",
inputSchema: {
reference: z.string(),
designation: z.string(),
prix: z.number().optional(),
marque: z.string(),
qtestock: z.number().optional(),
imageart: z.string().optional(),
scategorieID: z.string().optional(),
},
},
async (article) => {
const response = await apiFetch(API_URL, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(article),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 4. Modifier un article
server.registerTool(
"update_article",
{
description: "Modifier un article (seuls les champs envoyés sont modifiés)",
inputSchema: {
id: z.string(),
reference: z.string().optional(),
designation: z.string().optional(),
prix: z.number().optional(),
marque: z.string().optional(),
qtestock: z.number().optional(),
imageart: z.string().optional(),
scategorieID: z.string().optional(),
},
},
async ({ id, ...article }) => {
const response = await apiFetch(`${API_URL}/${id}`, {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(article),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 5. Supprimer un article
server.registerTool(
"delete_article",
{
description: "Supprimer un article",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`, { method: "DELETE" });
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
}
module.exports = articleTools;
