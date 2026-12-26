import { NextRequest, NextResponse } from "next/server";

const roleParChemin: Record<string, string> = {
  etudiant: "ETUDIANT",
  cantine: "DAME_CANTINE",
  admin: "ADMIN"
};

export function middleware(requete: NextRequest) {
  const [racine] = requete.nextUrl.pathname.split("/").filter(Boolean);
  const roleAttendu = roleParChemin[racine];
  if (!roleAttendu) return NextResponse.next();

  const role = requete.cookies.get("cantine-role")?.value;
  const connecte = requete.cookies.get("cantine-connecte")?.value === "oui";
  if (!connecte || !role) {
    const destination = new URL("/connexion", requete.url);
    destination.searchParams.set("retour", requete.nextUrl.pathname);
    return NextResponse.redirect(destination);
  }
  if (role !== roleAttendu) return NextResponse.redirect(new URL("/", requete.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/etudiant/:path*", "/cantine/:path*", "/admin/:path*"]
};
