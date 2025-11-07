import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, 'db.json');

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

const readDB = async () => {
    try {
        const data = await fs.readFile(dbPath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error("Error leyendo la base de datos:", error);
        return { participantes: [] };
    }
};

const writeDB = async (data) => {
    try {
        await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error("Error escribiendo en la base de datos:", error);
    }
};

// --- 1. NUEVA FUNCIÓN HELPER PARA QUITAR ACENTOS ---
const normalizeText = (text) => {
    return text
        .toLowerCase()
        .normalize("NFD") // Separa acentos (ej. 'á' -> 'a' + '´')
        .replace(/[\u0300-\u036f]/g, ""); // Quita los caracteres de acento
};

// --- ================================== ---
// --- ENDPOINTS DEL EXAMEN ---
// --- ================================== ---

// --- 2. ENDPOINT /api/listado (CORREGIDO) ---
app.get('/api/listado', async (req, res) => {
    console.log('GET /api/listado (Listado y Búsqueda)');
    const { q } = req.query;
    const db = await readDB();

    if (q) {
        // Normalizamos la búsqueda (ej. "raul")
        const busqueda = normalizeText(q.toString());

        const filtrados = db.participantes.filter(p => {
            // Normalizamos los datos de la "DB" (ej. "raúl" -> "raul")
            const nombre = normalizeText(p.nombre);
            const apellidos = normalizeText(p.apellidos);

            // Comparamos texto normalizado con texto normalizado
            return nombre.includes(busqueda) || apellidos.includes(busqueda);
        });
        res.json(filtrados);
    } else {
        res.json(db.participantes);
    }
});

// (El resto de tus endpoints están perfectos, los dejamos igual)
app.get('/api/participante/:id', async (req, res) => {
    console.log(`GET /api/participante/${req.params.id}`);
    const { id } = req.params;
    const db = await readDB();

    const participante = db.participantes.find(p => p.id === id);

    if (participante) {
        res.json(participante);
    } else {
        res.status(404).json({ message: 'Participante no encontrado' });
    }
});

app.post('/api/registro', async (req, res) => {
    console.log('POST /api/registro');
    const db = await readDB();

    const nuevoParticipante = {
        id: uuidv4(),
        nombre: req.body.nombre,
        apellidos: req.body.apellidos,
        email: req.body.email,
        twitter: req.body.twitter || '',
        ocupacion: req.body.ocupacion,
        avatar: req.body.avatar || 'https://reqres.in/img/faces/7-image.jpg'
    };

    db.participantes.push(nuevoParticipante);
    await writeDB(db);
    res.status(201).json(nuevoParticipante);
});

app.listen(PORT, () => {
    console.log(`API del Congreso (Backend) corriendo en http://localhost:${PORT}`);
});