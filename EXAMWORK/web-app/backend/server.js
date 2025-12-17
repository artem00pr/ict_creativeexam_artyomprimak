const express = require('express');
const cors = require('cors');
const db = require('./db');
const { MongoClient } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json());

/* ===================== */
/* DATABASE MODE CONTROL */
/* ===================== */

let currentMode = 'postgres';

const mongoClient = new MongoClient('mongodb://localhost:27017');
let mongoCollection;

async function initMongo() {
  if (!mongoCollection) {
    await mongoClient.connect();
    const mongoDb = mongoClient.db('lms');
    mongoCollection = mongoDb.collection('roles');
  }
}

app.get('/mode', (req, res) => {
  res.json({ mode: currentMode });
});

app.post('/mode/:db', async (req, res) => {
  const mode = req.params.db;

  if (mode !== 'postgres' && mode !== 'mongo') {
    return res.status(400).json({ error: 'Invalid database mode' });
  }

  if (mode === 'mongo') {
    await initMongo();
  }

  currentMode = mode;
  console.log(`[INFO] Database mode switched to ${currentMode}`);

  res.json({ mode: currentMode });
});

/* ===================== */
/* UTILITY */
/* ===================== */

function normalizeLevel(level) {
  if (!level || level < 1) return 1;
  if (level > 3) return 3;
  return level;
}

/* ===================== */
/* ROOT */
/* ===================== */

app.get('/', (req, res) => {
  res.send('LMS Role API is running');
});

/* ===================== */
/* GET ALL */
/* ===================== */

app.get('/items', async (req, res) => {
  try {
    if (currentMode === 'postgres') {
      const result = await db.query('SELECT * FROM roles ORDER BY id');
      return res.json(result.rows);
    } else {
      const roles = await mongoCollection.find().sort({ id: 1 }).toArray();
      return res.json(roles);
    }
  } catch {
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

/* ===================== */
/* GET BY ID */
/* ===================== */

app.get('/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (currentMode === 'postgres') {
      const result = await db.query('SELECT * FROM roles WHERE id=$1', [id]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Role not found' });
      }
      return res.json(result.rows[0]);
    } else {
      const role = await mongoCollection.findOne({ id });
      if (!role) {
        return res.status(404).json({ error: 'Role not found' });
      }
      return res.json(role);
    }
  } catch {
    res.status(500).json({ error: 'Failed to fetch role' });
  }
});

/* ===================== */
/* CREATE (duplicate check) */
/* ===================== */

app.post('/items', async (req, res) => {
  try {
    let { id, name, description, level } = req.body;

    if (!id || !name) {
      return res.status(400).json({ error: 'Invalid input data' });
    }

    id = Number(id);
    level = normalizeLevel(level);

    let exists;

    if (currentMode === 'postgres') {
      const check = await db.query('SELECT id FROM roles WHERE id=$1', [id]);
      exists = check.rows.length > 0;
    } else {
      exists = await mongoCollection.findOne({ id });
    }

    if (exists) {
      return res.status(409).json({ error: 'Role with this ID already exists' });
    }

    if (currentMode === 'postgres') {
      await db.query(
        'INSERT INTO roles VALUES ($1,$2,$3,$4)',
        [id, name, description, level]
      );
    } else {
      await mongoCollection.insertOne({ id, name, description, level });
    }

    console.log(`[INFO] Role created (id=${id}) in ${currentMode}`);
    res.sendStatus(201);
  } catch {
    res.status(500).json({ error: 'Failed to create role' });
  }
});

/* ===================== */
/* UPDATE */
/* ===================== */

app.put('/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    let { name, description, level } = req.body;

    level = normalizeLevel(level);

    if (currentMode === 'postgres') {
      const result = await db.query(
        'UPDATE roles SET name=$1, description=$2, level=$3 WHERE id=$4',
        [name, description, level, id]
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Role not found' });
      }
    } else {
      const result = await mongoCollection.updateOne(
        { id },
        { $set: { name, description, level } }
      );
      if (result.matchedCount === 0) {
        return res.status(404).json({ error: 'Role not found' });
      }
    }

    console.log(`[INFO] Role updated (id=${id}) in ${currentMode}`);
    res.sendStatus(200);
  } catch {
    res.status(500).json({ error: 'Failed to update role' });
  }
});

/* ===================== */
/* DELETE */
/* ===================== */

app.delete('/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (currentMode === 'postgres') {
      const result = await db.query('DELETE FROM roles WHERE id=$1', [id]);
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Role not found' });
      }
    } else {
      const result = await mongoCollection.deleteOne({ id });
      if (result.deletedCount === 0) {
        return res.status(404).json({ error: 'Role not found' });
      }
    }

    console.log(`[INFO] Role deleted (id=${id}) from ${currentMode}`);
    res.sendStatus(204);
  } catch {
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

/* ===================== */
/* CLEAR MONGO */
/* ===================== */

app.delete('/mongo/clear', async (req, res) => {
  if (currentMode !== 'mongo') {
    return res.status(400).json({ error: 'MongoDB mode is not active' });
  }

  await mongoCollection.deleteMany({});
  console.log('[INFO] MongoDB roles collection cleared');
  res.sendStatus(204);
});

app.listen(3001, () => {
  console.log('Server running on http://localhost:3001');
});
