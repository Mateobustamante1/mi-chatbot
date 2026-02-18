# 🤖 mi-chatbot

Widget de chatbot embebible para tiendas y sitios web, con IA gratuita usando Groq. El chatbot actúa como un asistente de ventas que conoce tu negocio, productos, FAQs y puede ayudar a concretar ventas.

## ✨ Características

- **Fácil integración**: Solo necesitas agregar un script tag a tu sitio web
- **IA gratuita**: Usa Groq (modelos como Mixtral) sin costo
- **Configuración flexible**: Cada seller puede configurar FAQs, productos, stock y datos relevantes
- **Diseño moderno**: Widget flotante responsive con animaciones suaves
- **Multi-tenant**: Soporta múltiples tiendas/sellers desde un solo backend
- **Rol seller y user**: Panel de configuración para sellers, chat para usuarios finales

## 🚀 Instalación

### 1. Clonar el repositorio

```bash
git clone git@github.com:Mateobustamante1/mi-chatbot.git
cd mi-chatbot
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Copia `.env.example` a `.env` y completa tus credenciales:

```bash
cp .env.example .env
```

Edita `.env`:

```env
GROQ_API_KEY=tu_api_key_de_groq_aqui
GROQ_MODEL=mixtral-8x7b-32768
PORT=4000
```

**Obtener API Key de Groq:**
1. Ve a [https://console.groq.com](https://console.groq.com)
2. Crea una cuenta o inicia sesión
3. Ve a "API Keys" y genera una nueva key
4. Cópiala en tu archivo `.env`

### 4. Iniciar el servidor

```bash
npm start
```

El servidor estará disponible en `http://localhost:4000`

## 📦 Integración en tu sitio web

### Opción 1: Integración básica (recomendada)

Agrega este código antes del cierre de `</body>` en tu HTML:

```html
<script>
  window.MI_CHATBOT_CONFIG = {
    storeId: "tu-store-id",
    apiUrl: "https://tu-dominio.com", // o http://localhost:4000 para desarrollo
    position: "bottom-right", // "bottom-right", "bottom-left", "top-right", "top-left"
    primaryColor: "#007bff", // Color principal del botón y header
    textColor: "#333333", // Color del texto
    backgroundColor: "#ffffff" // Color de fondo del modal
  };
</script>
<script src="https://tu-dominio.com/widget.js"></script>
```

### Opción 2: Integración con configuración mínima

```html
<script>
  window.MI_CHATBOT_CONFIG = {
    storeId: "tu-store-id",
    apiUrl: "https://tu-dominio.com"
  };
</script>
<script src="https://tu-dominio.com/widget.js"></script>
```

### Ejemplo completo

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Mi Tienda</title>
</head>
<body>
  <h1>Bienvenido a Mi Tienda</h1>
  <!-- Tu contenido aquí -->
  
  <!-- mi-chatbot -->
  <script>
    window.MI_CHATBOT_CONFIG = {
      storeId: "demo-store",
      apiUrl: "http://localhost:4000",
      position: "bottom-right",
      primaryColor: "#007bff"
    };
  </script>
  <script src="http://localhost:4000/widget.js"></script>
</body>
</html>
```

## ⚙️ Configuración de Seller

### Crear/Actualizar configuración de tu tienda

Puedes configurar tu tienda mediante API REST o editando directamente `data/sellers.json`.

#### Método 1: API REST

```bash
curl -X POST http://localhost:4000/api/sellers/tu-store-id/config \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mi Tienda Online",
    "description": "Vendemos productos de calidad con envío a todo el país",
    "extraInfo": "Horario de atención: Lunes a Viernes 9-18hs. Envíos gratis en compras mayores a $50.000",
    "faqs": [
      {
        "question": "¿Hacen envíos?",
        "answer": "Sí, hacemos envíos a todo el país. El costo se calcula según tu ubicación en el checkout."
      },
      {
        "question": "¿Qué métodos de pago aceptan?",
        "answer": "Aceptamos tarjetas, Mercado Pago y transferencias bancarias."
      }
    ],
    "products": [
      {
        "id": "prod-1",
        "name": "Producto Ejemplo",
        "description": "Descripción del producto",
        "price": 19990,
        "currency": "ARS",
        "stock": 25,
        "tags": ["categoria1", "categoria2"],
        "checkoutUrl": "https://tu-tienda.com/producto-ejemplo"
      }
    ]
  }'
```

#### Método 2: Editar `data/sellers.json` directamente

```json
{
  "tu-store-id": {
    "name": "Mi Tienda Online",
    "description": "Vendemos productos de calidad",
    "extraInfo": "Información adicional sobre tu negocio",
    "faqs": [
      {
        "question": "¿Hacen envíos?",
        "answer": "Sí, hacemos envíos a todo el país."
      }
    ],
    "products": [
      {
        "id": "prod-1",
        "name": "Producto Ejemplo",
        "price": 19990,
        "currency": "ARS",
        "stock": 25,
        "tags": ["categoria"],
        "checkoutUrl": "https://tu-tienda.com/producto"
      }
    ]
  }
}
```

### Estructura de configuración

```typescript
{
  "store-id": {
    "name": string,              // Nombre de tu tienda (requerido)
    "description": string,       // Descripción breve (requerido)
    "extraInfo": string,         // Info adicional (opcional)
    "faqs": [                    // Array de FAQs (opcional)
      {
        "question": string,
        "answer": string
      }
    ],
    "products": [                // Array de productos (opcional)
      {
        "id": string,
        "name": string,
        "description": string,   // opcional
        "price": number,
        "currency": string,      // ej: "ARS", "USD"
        "stock": number,
        "tags": string[],        // opcional
        "checkoutUrl": string    // opcional, link directo al producto
      }
    ]
  }
}
```

## 🎨 Personalización

### Colores y posición

Puedes personalizar el widget desde la configuración:

```javascript
window.MI_CHATBOT_CONFIG = {
  storeId: "tu-store-id",
  apiUrl: "https://tu-dominio.com",
  position: "bottom-right",    // "bottom-right" | "bottom-left" | "top-right" | "top-left"
  primaryColor: "#007bff",     // Color del botón y header
  textColor: "#333333",        // Color del texto de los mensajes del bot
  backgroundColor: "#ffffff"   // Color de fondo del modal
};
```

### Controlar el widget programáticamente

```javascript
// Abrir el chat
MiChatbot.open();

// Cerrar el chat
MiChatbot.close();

// Reinicializar con nueva configuración
MiChatbot.init({
  storeId: "nuevo-store-id",
  apiUrl: "https://otro-dominio.com"
});
```

## 📡 API Endpoints

### GET `/api/sellers/:storeId/config`

Obtiene la configuración de un seller.

**Respuesta:**
```json
{
  "name": "Mi Tienda",
  "description": "...",
  "faqs": [...],
  "products": [...]
}
```

### POST `/api/sellers/:storeId/config`

Crea o actualiza la configuración de un seller.

**Body:**
```json
{
  "name": "Mi Tienda",
  "description": "Descripción",
  "faqs": [...],
  "products": [...],
  "extraInfo": "..."
}
```

### POST `/api/chat`

Envía un mensaje al chatbot.

**Body:**
```json
{
  "storeId": "tu-store-id",
  "message": "¿Tienen stock de X?",
  "history": [
    { "role": "user", "content": "Hola" },
    { "role": "assistant", "content": "¡Hola! ¿En qué puedo ayudarte?" }
  ]
}
```

**Respuesta:**
```json
{
  "answer": "Sí, tenemos stock disponible..."
}
```

## 🏗️ Arquitectura

```
mi-chatbot/
├── server.js              # Servidor Express con endpoints API
├── public/
│   └── widget.js          # Widget embebible (JavaScript vanilla)
├── data/
│   └── sellers.json       # Configuraciones de sellers
├── package.json
├── .env.example
└── README.md
```

## 🔒 Seguridad y Despliegue

### Producción

1. **Variables de entorno**: Nunca subas tu `.env` al repositorio
2. **CORS**: Configura CORS apropiadamente en `server.js` para producción
3. **HTTPS**: Usa HTTPS en producción
4. **Rate limiting**: Considera agregar rate limiting para prevenir abuso
5. **Validación**: Valida y sanitiza todas las entradas del usuario

### Despliegue sugerido

- **Backend**: Vercel, Railway, Render, o cualquier servicio Node.js
- **Widget**: El widget se sirve desde el mismo backend en `/widget.js`
- **Base de datos**: Actualmente usa archivos JSON, considera migrar a una base de datos real para producción

## 🧪 Ejemplo de uso

1. Inicia el servidor: `npm start`
2. Configura un seller editando `data/sellers.json` o usando la API
3. Abre `demo.html` (puedes crearlo) o integra el widget en tu sitio
4. El chatbot responderá usando la configuración del seller y la IA de Groq

## 📝 Notas

- El chatbot usa el historial de conversación (últimos 10 mensajes) para contexto
- Las FAQs y productos se usan para construir el prompt del sistema
- El modelo por defecto es `mixtral-8x7b-32768` pero puedes cambiarlo en `.env`
- El widget es completamente autónomo y no requiere frameworks externos

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

MIT License

## 🆘 Soporte

Si tienes problemas o preguntas, abre un issue en GitHub.

---

Hecho con ❤️ para facilitar la integración de chatbots inteligentes en cualquier sitio web.
