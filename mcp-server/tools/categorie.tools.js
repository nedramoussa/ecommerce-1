// ============================================================
// Tools des catégories
// Service web utilisé : /api/categories (routes/categorie.route.js)
// ============================================================
const { z } = require("zod");
// Adresse de l'API Express
const API_URL = `${process.env.API_URL}/categories`;
function categorieTools(server, accessToken) {
const apiFetch = (url, options = {}) => fetch(url, {
...options,
headers: { ...options.headers, Authorization: accessToken },
});
// 1. Afficher la liste des catégories
server.registerTool(
"list_categories",
{
description: "Afficher la liste de toutes les catégories",
inputSchema: {},
},
async () => {
const response = await apiFetch(API_URL);
const categories = await response.json();
return { content: [{ type: "text", text: JSON.stringify(categories) }] };
}
);
// 2. Chercher une catégorie par son id
server.registerTool(
"get_categorie",
{
description: "Chercher une catégorie par son id",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`);
const categorie = await response.json();
return { content: [{ type: "text", text: JSON.stringify(categorie) }] };
}
);
// 3. Créer une nouvelle catégorie
server.registerTool(
"create_categorie",
{
description: "Créer une nouvelle catégorie",
inputSchema: {
nomcategorie: z.string(),
imagecategorie: z.string().optional(),
},
},
async (categorie) => {
const response = await apiFetch(API_URL, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(categorie),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 4. Modifier une catégorie
server.registerTool(
"update_categorie",
{
description: "Modifier une catégorie",
inputSchema: {
id: z.string(),
nomcategorie: z.string().optional(),
imagecategorie: z.string().optional(),
},
},
async ({ id, nomcategorie, imagecategorie }) => {
const response = await apiFetch(`${API_URL}/${id}`, {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ nomcategorie, imagecategorie }),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 5. Supprimer une catégorie
server.registerTool(
"delete_categorie",
{
description: "Supprimer une catégorie",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`, { method: "DELETE" });
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
}
module.exports = categorieTools;