import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH = process.env.VERCEL
  ? '/tmp/ignitia.db'
  : path.resolve('server/data/ignitia.db');

/**
 * Opens and initializes the SQLite database for Ignitia registrations and contact messages.
 */
export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pass_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      track TEXT NOT NULL,
      organization TEXT NOT NULL DEFAULT '',
      team_size INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(email, track)
    );

    CREATE INDEX IF NOT EXISTS idx_registrations_email ON registrations(email);
    CREATE INDEX IF NOT EXISTS idx_registrations_track ON registrations(track);

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT 'General Inquiry',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'received',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS merch_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      item_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'reserved',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const insertRegStmt = db.prepare(`
    INSERT INTO registrations (pass_code, name, email, phone, track, organization, team_size, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING id, pass_code, name, email, phone, track, organization, team_size, notes, created_at
  `);

  const lookupRegStmt = db.prepare(`
    SELECT id, pass_code, name, email, phone, track, organization, team_size, created_at
    FROM registrations
    WHERE pass_code = ? AND lower(email) = lower(?)
    LIMIT 1
  `);

  const countTotalStmt = db.prepare(`SELECT COUNT(*) AS total FROM registrations`);
  const countByTrackStmt = db.prepare(`
    SELECT track, COUNT(*) AS count
    FROM registrations
    GROUP BY track
    ORDER BY count DESC
  `);

  const insertContactStmt = db.prepare(`
    INSERT INTO contact_messages (ticket_id, name, email, subject, message)
    VALUES (?, ?, ?, ?, ?)
    RETURNING id, ticket_id, name, email, subject, message, status, created_at
  `);

  const insertMerchStmt = db.prepare(`
    INSERT INTO merch_orders (order_code, item_id, item_name, size, quantity, unit_price, total_price, buyer_name, buyer_email)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING id, order_code, item_id, item_name, size, quantity, unit_price, total_price, buyer_name, buyer_email, status, created_at
  `);

  const merchStatsStmt = db.prepare(`
    SELECT COUNT(*) AS orders, COALESCE(SUM(quantity), 0) AS units
    FROM merch_orders
  `);

  return {
    createRegistration({ passCode, name, email, phone = '', track, organization = '', teamSize = 1, notes = '' }) {
      const row = insertRegStmt.get(
        passCode,
        name,
        email.toLowerCase(),
        phone,
        track,
        organization,
        teamSize,
        notes
      );
      return formatRegistration(row);
    },

    findRegistration(passCode, email) {
      const row = lookupRegStmt.get(passCode.trim().toUpperCase(), email.trim().toLowerCase());
      return row ? formatRegistration(row) : null;
    },

    getRegistrationStats() {
      const { total } = countTotalStmt.get();
      const tracks = countByTrackStmt.all();
      const byTrack = {};
      for (const row of tracks) {
        byTrack[row.track] = row.count;
      }
      return { total, byTrack };
    },

    createContactMessage({ ticketId, name, email, subject = 'General Inquiry', message }) {
      const row = insertContactStmt.get(ticketId, name, email.toLowerCase(), subject, message);
      return {
        id: row.id,
        ticketId: row.ticket_id,
        name: row.name,
        email: row.email,
        subject: row.subject,
        message: row.message,
        status: row.status,
        createdAt: row.created_at,
      };
    },

    createMerchOrder({ orderCode, itemId, itemName, size, quantity, unitPrice, totalPrice, buyerName, buyerEmail }) {
      const row = insertMerchStmt.get(
        orderCode,
        itemId,
        itemName,
        size,
        quantity,
        unitPrice,
        totalPrice,
        buyerName,
        buyerEmail.toLowerCase()
      );
      return {
        id: row.id,
        orderCode: row.order_code,
        itemId: row.item_id,
        itemName: row.item_name,
        size: row.size,
        quantity: row.quantity,
        unitPrice: row.unit_price,
        totalPrice: row.total_price,
        buyerName: row.buyer_name,
        buyerEmail: row.buyer_email,
        status: row.status,
        createdAt: row.created_at,
      };
    },

    getMerchStats() {
      return merchStatsStmt.get();
    },

    close() {
      db.close();
    },
  };
}

function formatRegistration(row) {
  return {
    id: row.id,
    passCode: row.pass_code,
    name: row.name,
    email: row.email,
    phone: row.phone,
    track: row.track,
    organization: row.organization,
    teamSize: row.team_size,
    createdAt: row.created_at,
  };
}
