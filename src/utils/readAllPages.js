// The server may return fewer rows than requested. Cursor by primary key
// until an empty page rather than treating a short page as the end.
export async function readAllPages(fetchPage) {
  const rows = [];
  const seen = new Set();
  let cursor;
  for (;;) {
    const page = await fetchPage(cursor);
    if (!Array.isArray(page)) throw new Error('Invalid database response.');
    if (!page.length) return rows;
    for (const row of page) {
      if (!row?.id || seen.has(row.id)) throw new Error('Database pagination did not advance.');
      seen.add(row.id);
      rows.push(row);
    }
    cursor = page.at(-1).id;
  }
}
