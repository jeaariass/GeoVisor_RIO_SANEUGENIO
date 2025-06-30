import express from 'express';
import cors from 'cors';
import path from 'path';
import { readdir } from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Habilitar CORS para todas las peticiones
app.use(cors());

// Servir archivos estáticos de la carpeta public
app.use('/pdf', express.static(path.join(__dirname, 'public/pdf')));

// 2. Endpoint que lee el directorio y devuelve sólo los .pdf
app.get('/pdf-list', (req, res) => {
  const pdfDir = path.join(__dirname, 'public/pdf');
  fs.readdir(pdfDir, (err, files) => {
    if (err) return res.status(500).json({ error: 'No se pudo leer carpeta PDF' });
    const pdfs = files.filter(f => f.toLowerCase().endsWith('.pdf'));
    res.json({ pdfs });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor Express corriendo en http://localhost:${PORT}`);
});
