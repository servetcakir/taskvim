export async function readAllPages<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 500;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query(from, from + pageSize - 1);
    if (error) throw error;
    if (!data) throw new Error("The data request did not return a result.");
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}
