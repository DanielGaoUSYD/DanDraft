// Admin Data Explorer
//
// Provides read-only access to the small set of collections the admin UI
// is allowed to inspect. Three guardrails:
//   1. An explicit whitelist of collection names (no ad-hoc table access).
//   2. Per-collection field redaction (e.g. `users.passwordHash` is never
//      sent to the client, even to admins).
//   3. A hard cap on pageSize so a buggy UI can't accidentally stream
//      tens of thousands of documents.
//
// Writes / deletes / arbitrary queries are deliberately not exposed here —
// admins should go through the dedicated management endpoints instead,
// which apply domain validation and audit logging.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

// Allowed collections + the fields we must never leak. Kept in one place
// so additions require an obvious edit here rather than a schema hunt.
interface TableDefinition {
  // URL slug / display name returned by GET /admin/explorer/tables.
  name: string;
  // Underlying MongoDB collection name.
  collection: string;
  // Short human label for the UI.
  label: string;
  // Fields stripped from every returned document. Matched as Mongo
  // projection exclusions.
  redacted: string[];
}

const TABLES: TableDefinition[] = [
  {
    name: 'users',
    collection: 'users',
    label: 'Users',
    // `passwordHash` would let a compromised admin session exfiltrate
    // credentials wholesale. The user-management endpoints already strip
    // it via UsersService.toSafe; we mirror that here.
    redacted: ['passwordHash'],
  },
  {
    name: 'projects',
    collection: 'projects',
    label: 'Projects',
    redacted: [],
  },
  // Mongoose Vote model uses collection `project_votes` (see vote.schema.ts).
  {
    name: 'project_votes',
    collection: 'project_votes',
    label: 'Project votes',
    redacted: [],
  },
  {
    name: 'counters',
    collection: 'counters',
    label: 'Counters',
    redacted: [],
  },
];

export interface ExplorerTableMeta {
  name: string;
  label: string;
  count: number;
}

export interface ExplorerPageResult {
  name: string;
  label: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  // Field names in the first document's shape — lets the UI auto-build a
  // table header without hard-coding per-table column lists.
  columns: string[];
  items: Record<string, unknown>[];
}

@Injectable()
export class AdminExplorerService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async listTables(): Promise<ExplorerTableMeta[]> {
    // One round-trip per table to grab doc counts. Acceptable because the
    // whitelist is tiny (<10) and counts are already cheap on these
    // collections.
    const out: ExplorerTableMeta[] = [];
    for (const t of TABLES) {
      let count = 0;
      try {
        count = await this.connection.collection(t.collection).countDocuments();
      } catch {
        // Missing collections report 0 rather than 500ing the whole list.
        count = 0;
      }
      out.push({ name: t.name, label: t.label, count });
    }
    return out;
  }

  async getTablePage(
    name: string,
    page: number,
    pageSize: number,
  ): Promise<ExplorerPageResult> {
    const def = TABLES.find((t) => t.name === name);
    if (!def) {
      // Matches the other "not found" contracts in the codebase; never
      // leak which whitelist exists by echoing the requested name.
      throw new NotFoundException(`Unknown table: ${name}`);
    }

    const safePage = Math.max(1, Math.floor(page) || 1);
    // Cap at 200 to match Projects / Users list endpoints. Lower default
    // because the explorer dumps raw documents, which can be heavy.
    const safeSize = Math.min(200, Math.max(1, Math.floor(pageSize) || 50));

    const coll = this.connection.collection(def.collection);

    // Build a projection that excludes redacted fields in one pass. Using
    // `0` projections is mutually exclusive with `1` projections on the
    // same query, so we stick to pure exclusions.
    const projection: Record<string, 0> = {};
    for (const f of def.redacted) projection[f] = 0;

    const [total, rows] = await Promise.all([
      coll.countDocuments(),
      coll
        .find({}, { projection })
        .sort({ _id: -1 })
        .skip((safePage - 1) * safeSize)
        .limit(safeSize)
        .toArray(),
    ]);

    // Normalise ObjectIds / Dates to JSON-serialisable primitives so the
    // frontend renders them without extra helpers. We keep everything
    // else as-is — admins should see the real shape.
    const items = rows.map((row) => this.toJsonSafe(row));

    // Derive column order from the first row: _id first (always present),
    // then every other field in declaration order. Falls back to empty
    // array on an empty collection.
    const columns =
      items.length > 0 ? this.orderedColumnsOf(items[0]) : [];

    return {
      name: def.name,
      label: def.label,
      page: safePage,
      pageSize: safeSize,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / safeSize),
      columns,
      items,
    };
  }

  // ObjectIds and Dates need to be strings before the Nest serializer
  // hands them off, otherwise axios / fetch consumers see `{ "$oid": ... }`
  // or a timestamp depending on driver version. Keep this defensive but
  // cheap — we only walk one level deep, nested refs stay as-is and the
  // UI can pretty-print them.
  private toJsonSafe(obj: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = this.scalar(v);
    }
    return out;
  }

  private scalar(v: unknown): unknown {
    if (v == null) return v;
    if (v instanceof Date) return v.toISOString();
    // Mongoose ObjectId has a bespoke toString; driver BSON ObjectIds
    // expose toHexString. Both land on String() = hex.
    if (
      typeof v === 'object' &&
      (v as { _bsontype?: string })._bsontype === 'ObjectId'
    ) {
      return String(v);
    }
    return v;
  }

  private orderedColumnsOf(row: Record<string, unknown>): string[] {
    const keys = Object.keys(row);
    // Pin _id first for consistency; leave everything else in insertion
    // order.
    const withoutId = keys.filter((k) => k !== '_id');
    return keys.includes('_id') ? ['_id', ...withoutId] : withoutId;
  }
}
