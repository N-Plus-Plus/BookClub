import { scoreScopeSql } from './score-scope';

/** Request-scoped compatibility checks; never cache across database/schema lifetimes. */
export class SchemaCapabilities {
  constructor(private db: D1Database) {}
  private scoreScopeTables?: Promise<Set<string>>;
  private supportedScoreScopeTables() {
    return this.scoreScopeTables ??= this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('ai_predictions','builder_set_retirements')")
      .all<{name:string}>().then(({results})=>new Set(results.map(row=>row.name)));
  }
  predictionsSupported() {
    return this.supportedScoreScopeTables().then(tables=>tables.has('ai_predictions'));
  }
  builderRetirementsSupported() {
    return this.supportedScoreScopeTables().then(tables=>tables.has('builder_set_retirements'));
  }
  async scoreScope(id: string) {
    const tables = await this.supportedScoreScopeTables();
    return scoreScopeSql(id,tables.has('ai_predictions'),tables.has('builder_set_retirements'));
  }
  private enrichmentCapability?: Promise<boolean>;
  enrichmentSupported() {
    return this.enrichmentCapability ??= this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='movie_provider_enrichment_state'").first().then(Boolean);
  }
  private directorCapability?: Promise<boolean>;
  hasDirector() {
    return this.directorCapability ??= this.db.prepare('PRAGMA table_info(movies)').all<{name:string}>()
      .then(result => result.results.some(column => column.name === 'director'));
  }
}
