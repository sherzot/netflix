import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { connectDatabase } from "@/lib/mongoose";
import { createAccountSchema } from "@/lib/validation";
import Account from "@/database/account";

export const dynamic = "force-dynamic";

function error(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

async function owner(req: NextRequest) {
  const secret = process.env.SECRET_KEY;
  if (!secret) return null;
  const token = await getToken({ req, secret });
  return token?.sub;
}

export async function POST(req: NextRequest) {
  const uid = await owner(req);
  if (!uid) return error("Unauthorized", 401);
  const input = createAccountSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) return error("Invalid profile", 400);
  const { name, pin } = input.data;
  await connectDatabase();
  if (await Account.exists({ uid, name })) {
    return NextResponse.json({ success: false, message: "You already have an account" });
  }
  if ((await Account.countDocuments({ uid })) >= 4) {
    return NextResponse.json({ success: false, message: "You can only have 4 accounts" });
  }
  const account = await Account.create({ name, pin: await hash(pin, 10), uid });
  return NextResponse.json({ success: true, data: { _id: account._id, uid, name } });
}

export async function GET(req: NextRequest) {
  const uid = await owner(req);
  if (!uid) return error("Unauthorized", 401);
  await connectDatabase();
  const accounts = await Account.find({ uid }).select("_id uid name");
  return NextResponse.json({ success: true, data: accounts });
}

export async function DELETE(req: NextRequest) {
  const uid = await owner(req);
  if (!uid) return error("Unauthorized", 401);
  const id = req.nextUrl.searchParams.get("id");
  if (!id || !/^[a-f0-9]{24}$/i.test(id)) return error("Invalid account id", 400);
  await connectDatabase();
  const account = await Account.findOneAndDelete({ _id: id, uid });
  if (!account) return error("Profile not found", 404);
  return NextResponse.json({ success: true, message: "Account deleted successfully" });
}
