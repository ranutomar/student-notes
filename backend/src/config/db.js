const fs = require('fs/promises');
const path = require('path');

const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/db.json');

function getDbPath() {
  if (process.env.DB_FILE && process.env.DB_FILE.trim()) {
    return path.resolve(__dirname, '../..', process.env.DB_FILE.trim());
  }
  return DEFAULT_DB_PATH;
}

let writeQueue = Promise.resolve();

async function ensureDbFile() {
  const dbPath = getDbPath();
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
  try {
    await fs.access(dbPath);
  } catch {
    const initial = JSON.stringify({ users: [], notes: [] }, null, 2);
    await fs.writeFile(dbPath, initial, 'utf8');
  }
  return dbPath;
}

async function readDb() {
  const dbPath = await ensureDbFile();
  const raw = await fs.readFile(dbPath, 'utf8');
  const parsed = JSON.parse(raw || '{}');
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
  };
}

function updateDb(mutator) {
  const task = writeQueue.then(async () => {
    const dbPath = await ensureDbFile();
    const data = await readDb();
    const result = await mutator(data);
    const tmpPath = `${dbPath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpPath, dbPath);
    return result;
  });

  writeQueue = task.catch(() => {});
  return task;
}

async function initDB() {
  const dbPath = await ensureDbFile();
  console.log(`Local file database ready at ${dbPath}`);
  return dbPath;
}

module.exports = { initDB, readDb, updateDb, getDbPath };
