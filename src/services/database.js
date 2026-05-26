import * as SQLite from 'expo-sqlite';

export const database = SQLite.openDatabaseSync('giroApp.db');

export const initDatabase = () => {
  // 1. Tabela de Contas de Recebimento (NOVA)
  database.execSync(`
    CREATE TABLE IF NOT EXISTS contas_recebimento (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE
    );
  `);

  // Insere a sua conta padrão do print se a tabela estiver limpa
  const qtdContas = database.getAllSync('SELECT COUNT(*) as total FROM contas_recebimento')[0].total;
  if (qtdContas === 0) {
    database.runSync("INSERT INTO contas_recebimento (nome) VALUES ('Mercado Pago — Henrique Venâncio dos Santos')");
    database.runSync("INSERT INTO contas_recebimento (nome) VALUES ('Caixa Econômica — Poupança')");
    database.runSync("INSERT INTO contas_recebimento (nome) VALUES ('Dinheiro / Caixa Físico')");
  }

  // 2. Garante a tabela de Fornecedores
  database.execSync(`
    CREATE TABLE IF NOT EXISTS fornecedores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE
    );
  `);

  // 3. Garante a tabela de Produtos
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

  // 4. Garante a tabela de Vendas
  database.execSync(`
    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_produto INTEGER NOT NULL,
      plataforma TEXT NOT NULL,
      status_pagamento TEXT NOT NULL,
      conta_recebimento TEXT NOT NULL,
      termo_garantia TEXT,
      data_venda TEXT NOT NULL,
      valor_venda_real REAL NOT NULL,
      FOREIGN KEY (id_produto) REFERENCES produtos (id)
    );
  `);
};