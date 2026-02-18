const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, "data");
const SELLERS_FILE = path.join(DATA_DIR, "sellers.json");

function loadSellers() {
  try {
    const raw = fs.readFileSync(SELLERS_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("No se pudo leer sellers.json, usando estructura vacía.", err.message);
    return {};
  }
}

function saveSellers(sellers) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(SELLERS_FILE, JSON.stringify(sellers, null, 2), "utf8");
}

function getSellerConfig(storeId) {
  const sellers = loadSellers();
  return sellers[storeId] || null;
}

function upsertSellerConfig(storeId, config) {
  const sellers = loadSellers();
  sellers[storeId] = {
    ...sellers[storeId],
    ...config,
  };
  saveSellers(sellers);
  return sellers[storeId];
}

function buildSystemPrompt(seller) {
  const faqsText =
    (seller.faqs || [])
      .map((f, idx) => `P${idx + 1}. Pregunta: ${f.question}\n   Respuesta: ${f.answer}`)
      .join("\n") || "Sin FAQs definidas.";

  const productsText =
    (seller.products || [])
      .map(
        (p) =>
          `- ${p.name} (id: ${p.id}) | precio: ${p.price} ${p.currency || ""} | stock: ${
            p.stock
          } | tags: ${(p.tags || []).join(", ")}`
      )
      .join("\n") || "Sin productos configurados.";

  const extraInfo = seller.extraInfo || "Sin información adicional.";

  return [
    "Eres un asistente de ventas experto que actúa como si fueras el dueño de la empresa.",
    `Nombre del negocio: ${seller.name || "Negocio sin nombre"}.`,
    `Descripción del negocio: ${seller.description || "Sin descripción"}.`,
    "",
    "Tu objetivo principal es ayudar a los usuarios a encontrar el producto o servicio ideal, resolver sus dudas y guiarlos hasta concretar la venta (por ejemplo, llevarlos al checkout, link de compra o explicar claramente los pasos).",
    "",
    "Responde SIEMPRE en el mismo idioma en el que te habla el usuario (si no estás seguro, usa español).",
    "Estilo de comunicación: cercano, claro, breve, pero proactivo para cerrar la venta. Nunca inventes información crítica como precios o disponibilidad si no las tienes con claridad.",
    "",
    "Información estructurada que puedes usar:",
    "",
    "FAQs:",
    faqsText,
    "",
    "Productos (stock y datos relevantes):",
    productsText,
    "",
    "Información adicional proporcionada por el seller:",
    extraInfo,
    "",
    "Instrucciones:",
    "- Usa las FAQs y productos como conocimiento principal.",
    "- Si el usuario pregunta algo que no está cubierto, razona con la información disponible y admite cuando algo no lo sabes con certeza.",
    "- Siempre que tenga sentido, sugiere productos específicos (con nombre) y explica por qué encajan con lo que busca.",
    "- Si existe un campo 'checkoutUrl' en el producto, úsalo para indicar al usuario cómo terminar la compra.",
  ].join("\n");
}

function pickRelevantFaqs(userMessage, faqs, limit = 5) {
  if (!Array.isArray(faqs)) return [];
  const terms = userMessage
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 3);

  const scored = faqs.map((f) => {
    const text = `${f.question} ${f.answer}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (text.includes(term)) score += 1;
    }
    return { faq: f, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.faq);
}

async function callGroqChat({ systemPrompt, userMessage, history }) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Falta GROQ_API_KEY en el entorno.");
  }

  const url = "https://api.groq.com/openai/v1/chat/completions";

  const messages = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  if (Array.isArray(history)) {
    for (const m of history) {
      if (m.role && m.content) messages.push(m);
    }
  }
  messages.push({ role: "user", content: userMessage });

  const body = {
    model: process.env.GROQ_MODEL || "mixtral-8x7b-32768",
    messages,
    temperature: 0.4,
    max_tokens: 512,
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("Error de Groq:", res.status, text);
    throw new Error(`Groq API error: ${res.status}`);
  }

  const data = await res.json();
  const choice = data.choices && data.choices[0];
  const content = choice?.message?.content || "No pude generar una respuesta en este momento.";
  return content;
}

app.use("/public", express.static(path.join(__dirname, "public")));

app.get("/api/sellers/:storeId/config", (req, res) => {
  const { storeId } = req.params;
  const seller = getSellerConfig(storeId);
  if (!seller) {
    return res.status(404).json({ error: "Seller no encontrado" });
  }
  res.json(seller);
});

app.post("/api/sellers/:storeId/config", (req, res) => {
  const { storeId } = req.params;
  const body = req.body || {};

  if (!body.name || !body.description) {
    return res
      .status(400)
      .json({ error: "Se requieren al menos 'name' y 'description' en el cuerpo." });
  }

  const updated = upsertSellerConfig(storeId, {
    name: body.name,
    description: body.description,
    faqs: body.faqs || [],
    products: body.products || [],
    extraInfo: body.extraInfo || "",
  });

  res.json(updated);
});

app.post("/api/chat", async (req, res) => {
  const { storeId, message, history } = req.body || {};

  if (!storeId || !message) {
    return res
      .status(400)
      .json({ error: "Se requieren 'storeId' y 'message' en el cuerpo." });
  }

  const seller = getSellerConfig(storeId);
  if (!seller) {
    return res
      .status(404)
      .json({ error: "No existe configuración para este storeId." });
  }

  try {
    const relevantFaqs = pickRelevantFaqs(message, seller.faqs || []);
    const enrichedSeller = {
      ...seller,
      faqs: relevantFaqs.length ? relevantFaqs : seller.faqs,
    };

    const systemPrompt = buildSystemPrompt(enrichedSeller);
    const answer = await callGroqChat({
      systemPrompt,
      userMessage: message,
      history,
    });

    res.json({
      answer,
    });
  } catch (err) {
    console.error("Error en /api/chat:", err);
    res.status(500).json({ error: "Error interno al generar respuesta." });
  }
});

app.get("/widget.js", (req, res) => {
  const widgetPath = path.join(__dirname, "public", "widget.js");
  if (!fs.existsSync(widgetPath)) {
    return res.status(404).send("// widget.js no encontrado");
  }
  res.type("application/javascript");
  fs.createReadStream(widgetPath).pipe(res);
});

app.get("/", (req, res) => {
  res.type("text/plain").send("mi-chatbot backend en ejecución.");
});

app.listen(PORT, () => {
  console.log(`mi-chatbot escuchando en http://localhost:${PORT}`);
});

