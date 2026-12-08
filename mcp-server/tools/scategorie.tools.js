// ============================================================
// Tools des sous-catégories
// Service web utilisé : /api/scategories (routes/scategorie.route.js)
// ============================================================
const { z } = require("zod");
// Adresse de l'API Express
const API_URL = `${process.env.API_URL}/scategories`;
function scategorieTools(server, accessToken) {
const apiFetch = (url, options = {}) => fetch(url, {
...options,
headers: { ...options.headers, Authorization: accessToken },
});
// 1. Afficher la liste des sous-catégories
server.registerTool(
"list_scategories",
{
description: "Afficher la liste de toutes les sous-catégories",
inputSchema: {},
},
async () => {
const response = await apiFetch(API_URL);
const scategories = await response.json();
return { content: [{ type: "text", text: JSON.stringify(scategories) }] };
}
);
// 2. Chercher une sous-catégorie par son id
server.registerTool(
"get_scategorie",
{
description: "Chercher une sous-catégorie par son id",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`);
const scategorie = await response.json();
return { content: [{ type: "text", text: JSON.stringify(scategorie) }] };
}
);
// 3. Afficher les sous-catégories d'une catégorie
server.registerTool(
"list_scategories_by_categorie",
{
description: "Afficher les sous-catégories d'une catégorie",
inputSchema: { categorieID: z.string() },
},
async ({ categorieID }) => {
const response = await apiFetch(`${API_URL}/cat/${categorieID}`);
const scategories = await response.json();
return { content: [{ type: "text", text: JSON.stringify(scategories) }] };
}
);
// 4. Créer une nouvelle sous-catégorie
server.registerTool(
"create_scategorie",
{
description: "Créer une nouvelle sous-catégorie",
inputSchema: {
nomscategorie: z.string(),
imagescat: z.string().optional(),
categorieID: z.string(),
},
},
async (scategorie) => {
const response = await apiFetch(API_URL, {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(scategorie),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 5. Modifier une sous-catégorie
server.registerTool(
"update_scategorie",
{
description: "Modifier une sous-catégorie",
inputSchema: {
id: z.string(),
nomscategorie: z.string().optional(),
imagescat: z.string().optional(),
categorieID: z.string().optional(),
},
},
async ({ id, nomscategorie, imagescat, categorieID }) => {
const response = await apiFetch(`${API_URL}/${id}`, {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ nomscategorie, imagescat, categorieID }),
});
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
// 6. Supprimer une sous-catégorie
server.registerTool(
"delete_scategorie",
{
description: "Supprimer une sous-catégorie",
inputSchema: { id: z.string() },
},
async ({ id }) => {
const response = await apiFetch(`${API_URL}/${id}`, { method: "DELETE" });
const data = await response.json();
return { content: [{ type: "text", text: JSON.stringify(data) }] };
}
);
}
module.exports = scategorieTools;
