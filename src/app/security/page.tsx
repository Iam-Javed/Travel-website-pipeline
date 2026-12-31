import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnterSecondStep, SetupSecondStep } from "@/components/security";
import { currentUser, isStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Two-step sign-in", robots: { index: false } };
export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return (
    <div className="wrap section"><div className="narrow stack">
      <h1>Two-step sign-in</h1>
      {u.mfa ? <p className="notice good">On. You entered a code for this session.</p>
        : u.mfa_on ? <EnterSecondStep goTo={isStaff(u) ? "/admin" : "/account"} />
        : <><p>A code from your phone, as well as your password. {isStaff(u) ? "The admin area needs it." : ""}</p><SetupSecondStep /></>}
    </div></div>
  );
}
