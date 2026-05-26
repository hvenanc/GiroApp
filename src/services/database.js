import * as SQLite from 'expo-sqlite';

export const database = SQLite.openDatabaseSync('giroApp.db');

export const initDatabase = () => {
  // Criação base
  database.execSync(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      quantidade INTEGER NOT NULL,
      status_envio TEXT,
      origem_fornecedor TEXT,
      valor_investido REAL NOT NULL,
      valor_venda REAL NOT NULL,
      imagem TEXT,
      local_venda TEXT,
      custo_anuncio REAL DEFAULT 0,
      custo_frete REAL DEFAULT 0,
      custo_reparo REAL DEFAULT 0,
      a_caminho INTEGER DEFAULT 0
    );
  `);

  // Migração manual simples: Tenta adicionar colunas novas se o usuário já tiver o banco antigo
  const colunas = [
    "ALTER TABLE produtos ADD COLUMN imagem TEXT",
    "ALTER TABLE produtos ADD COLUMN local_venda TEXT",
    "ALTER TABLE produtos ADD COLUMN custo_anuncio REAL DEFAULT 0",
    "ALTER TABLE produtos ADD COLUMN custo_frete REAL DEFAULT 0",
    "ALTER TABLE produtos ADD COLUMN custo_reparo REAL DEFAULT 0",
    "ALTER TABLE produtos ADD COLUMN a_caminho INTEGER DEFAULT 0"
  ];

  colunas.forEach(sql => {
    try { database.execSync(sql); } catch (e) { /* Coluna já existe */ }
  });
};