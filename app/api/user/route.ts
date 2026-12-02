import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { Role } from "@/app/types";
import { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be logged in to access user information" },
        { status: 401 },
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("teamId");
    const role = searchParams.get("role");

    // The user's own team. If they have no team, fall back to just themselves,
    // so an empty teamId never turns into "no filter" and exposes everyone.
    const ownTeam: Prisma.UserWhereInput = user.teamId
      ? { teamId: user.teamId }
      : { id: user.id };

    // 1. Permission scope: what this user is allowed to see.
    let scope: Prisma.UserWhereInput;

    if (user.role === Role.ADMIN) {
      scope = {};
    } else if (user.role === Role.MANAGER) {
      scope = { OR: [ownTeam, { role: Role.USER }] };
    } else {
      scope = { ...ownTeam, role: { not: Role.ADMIN } };
    }

    // 2. Query filters: what the user asked for. These can only narrow the scope.
    const filters: Prisma.UserWhereInput = {};

    if (teamId) {
      filters.teamId = teamId;
    }

    if (role) {
      if (!Object.values(Role).includes(role as Role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      filters.role = role as Role;
    }

    const users = await prisma.user.findMany({
      where: { AND: [scope, filters] },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        team: {
          select: {
            id: true,
            name: true,
          },
        },
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ users });
  } catch (err) {
    console.error("get users error", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
