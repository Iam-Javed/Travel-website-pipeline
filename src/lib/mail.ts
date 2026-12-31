import { after } from "next/server";
import nodemailer from "nodemailer";

export const mailOn = () => !!process.env.SMTP_URL && !!process.env.MAIL_FROM;
export const site = () => process.env.APP_ORIGIN ?? "http://localhost:3000";

/** Sends after the page has answered: nobody waits for it, and its timing gives nothing away. */
export function sendLater(to: string, subject: string, text: string) {
  if (!mailOn()) return;
  after(async () => {
    const t = nodemailer.createTransport(process.env.SMTP_URL!);
    try {
      await t.sendMail({ from: process.env.MAIL_FROM, to: { name: "", address: to }, subject, text: `${text}\n\nLet's Travel\n${site()}` });
    } catch (e) {
      console.error("email not sent:", subject, e instanceof Error ? e.message : e);
    } finally { t.close(); }
  });
}
export const tellOwner = (subject: string, text: string) => { if (process.env.OWNER_EMAIL) sendLater(process.env.OWNER_EMAIL, subject, text); };
