import { staffOnly } from "@/lib/admin";
import { query } from "@/lib/db";

type Row = { id: string; name: string; email: string; joined: string; enquiries: number };
export default async function Page() {
  await staffOnly("customers");
  const rows = await query<Row>(
    `SELECT u.id, u.name, u.email, to_char(u.created_at AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY') AS joined,
       (SELECT count(*)::int FROM enquiries e WHERE e.user_id = u.id) AS enquiries
     FROM users u WHERE u.role = 'customer' ORDER BY u.created_at DESC LIMIT 200`);
  if (!rows.length) return <p>No customers have registered yet.</p>;
  return <div className="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Enquiries</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.email}</td><td>{r.joined}</td><td>{r.enquiries}</td></tr>)}</tbody></table></div>;
}
