export function activeBuilderSql(id: string, retirements: boolean) {
  return retirements ? `NOT EXISTS(SELECT 1 FROM builder_set_retirements r WHERE r.builder_id=${id})` : '1';
}

/** Canonical provider-score scope; saved relationships disclose no private set context. */
export function scoreScopeSql(id: string, predictions: boolean, retirements: boolean) {
  return `EXISTS(SELECT 1 FROM classics WHERE movie_id=${id})
    OR EXISTS(SELECT 1 FROM session_movies sm JOIN sessions s ON s.id=sm.session_id WHERE sm.movie_id=${id} AND s.deleted_at IS NULL)
    OR ${id} IN (SELECT DISTINCT bm.movie_id FROM builder_movies bm WHERE ${activeBuilderSql('bm.builder_id',retirements)})
    ${predictions ? `OR EXISTS(SELECT 1 FROM ai_predictions p WHERE p.movie_id=${id})` : ''}`;
}
