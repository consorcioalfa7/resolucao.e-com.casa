import { AdminLogin } from "@/components/AdminLogin";
import { isAdmin } from "@/lib/admin";
import { listResolutionRows, type AdminRow } from "@/lib/admin-data";
import { eur } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <section className="card">
        <h1>Admin — Resolução</h1>
        <AdminLogin />
      </section>
    );
  }
  let rows: AdminRow[] = [];
  let error: string | null = null;
  try {
    rows = await listResolutionRows();
  } catch (err) {
    error = err instanceof Error ? err.message : "Erro ao ler Stripe";
  }
  const paid = rows
    .filter((r) => r.kind === "pagamento" && r.status === "succeeded")
    .reduce((sum, r) => sum + r.amountCents, 0);
  const refunded = rows
    .filter((r) => r.kind === "reembolso")
    .reduce((sum, r) => sum + r.amountCents, 0);
  return (
    <section className="card">
      <h1>Admin — Resolução</h1>
      <p>
        Estado lido da Stripe (metadados caseRef), sem base de dados.
        Cobrado em resgates: <strong>{eur(paid)}</strong> · Reembolsado:{" "}
        <strong>{eur(refunded)}</strong>
      </p>
      <p>
        <a className="btn olive" href="/api/admin/export">
          Exportar CSV contabilidade
        </a>
      </p>
      {error && <p className="warn">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Tipo</th>
            <th>Caso</th>
            <th>Encomenda</th>
            <th>Valor</th>
            <th>Estado</th>
            <th>Data</th>
            <th>Detalhe</th>
            <th>Entrega</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.kind}</td>
              <td>{r.caseRef}</td>
              <td>{r.orderNumber}</td>
              <td>{eur(r.amountCents)}</td>
              <td>{r.status}</td>
              <td>{r.created.slice(0, 16).replace("T", " ")}</td>
              <td>{r.detail}</td>
              <td>{r.delivery}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={8}>Sem registos ainda.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
