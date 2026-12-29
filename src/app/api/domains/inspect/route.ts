import { resolve, resolve6 } from "node:dns/promises";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import { getAuthenticatedSupabase } from "@/lib/supabase/auth-context";

type DomainInspection = {
  registrar: string | null;
  registeredOn: string | null;
  expiryDate: string | null;
};

function normalizeDomain(value: string) {
  const domain = value
    .trim()
    .replace(/^[a-z][a-z\d+.-]*:\/\//i, "")
    .replace(/^www\./i, "")
    .split(/[/?#]/, 1)[0]
    .replace(/\.$/, "")
    .toLowerCase();
  return /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(
    domain,
  )
    ? domain
    : null;
}

function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) {
    const [first, second, third] = address.split(".").map(Number);
    return !(
      first === 0 ||
      first === 10 ||
      first === 127 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && (second === 0 || second === 168)) ||
      (first === 198 && (second === 18 || second === 19 || second === 51)) ||
      (first === 203 && second === 0 && third === 113) ||
      first >= 224
    );
  }
  if (family === 6) {
    const firstBlock = Number.parseInt(address.split(":")[0] || "0", 16);
    return (
      firstBlock >= 0x2000 &&
      firstBlock <= 0x3fff &&
      !address.toLowerCase().startsWith("2001:db8:")
    );
  }
  return false;
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function rdapDetails(payload: unknown): DomainInspection {
  if (!payload || typeof payload !== "object") {
    return { registrar: null, registeredOn: null, expiryDate: null };
  }
  const result = payload as Record<string, unknown>;
  const events = Array.isArray(result.events) ? result.events : [];
  const eventDate = (action: string) => {
    const event = events.find(
      (item) =>
        item &&
        typeof item === "object" &&
        (item as Record<string, unknown>).eventAction === action,
    ) as Record<string, unknown> | undefined;
    return dateOnly(event?.eventDate);
  };
  const entities = Array.isArray(result.entities) ? result.entities : [];
  const registrarEntity = entities.find(
    (entity) =>
      entity &&
      typeof entity === "object" &&
      Array.isArray((entity as Record<string, unknown>).roles) &&
      ((entity as Record<string, unknown>).roles as unknown[]).includes(
        "registrar",
      ),
  ) as Record<string, unknown> | undefined;
  const vcard = registrarEntity?.vcardArray;
  const vcardEntries = Array.isArray(vcard) && Array.isArray(vcard[1]) ? vcard[1] : [];
  const registrarEntry = vcardEntries.find(
    (entry) =>
      Array.isArray(entry) &&
      (entry[0] === "fn" || entry[0] === "org") &&
      typeof entry[3] === "string",
  ) as unknown[] | undefined;

  return {
    registrar: registrarEntry ? String(registrarEntry[3]) : null,
    registeredOn: eventDate("registration"),
    expiryDate: eventDate("expiration"),
  };
}

async function lookupRdap(domain: string): Promise<DomainInspection> {
  try {
    const response = await fetch(`https://rdap.org/domain/${domain}`, {
      headers: { Accept: "application/rdap+json, application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error("RDAP lookup failed.");
    return rdapDetails((await response.json()) as unknown);
  } catch {
    return { registrar: null, registeredOn: null, expiryDate: null };
  }
}

async function resolveAddresses(domain: string) {
  const results = await Promise.allSettled([resolve(domain), resolve6(domain)]);
  return results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
}

function checkTls(domain: string, address: string) {
  return new Promise<{ sslValid: boolean; sslExpiryDate: string | null }>(
    (resolveResult) => {
      let completed = false;
      const finish = (sslValid: boolean, sslExpiryDate: string | null) => {
        if (completed) return;
        completed = true;
        clearTimeout(timer);
        socket.destroy();
        resolveResult({ sslValid, sslExpiryDate });
      };
      const socket = tlsConnect({
        host: address,
        port: 443,
        servername: domain,
        rejectUnauthorized: false,
      });
      const timer = setTimeout(() => finish(false, null), 5_000);
      socket.once("secureConnect", () => {
        const validTo = socket.getPeerCertificate().valid_to;
        const expiry = validTo ? new Date(validTo) : null;
        const sslExpiryDate =
          expiry && !Number.isNaN(expiry.getTime())
            ? expiry.toISOString().slice(0, 10)
            : null;
        finish(
          socket.authorized && Boolean(expiry && expiry.getTime() > Date.now()),
          sslExpiryDate,
        );
      });
      socket.once("error", () => finish(false, null));
    },
  );
}

export async function GET(request: Request) {
  const { user } = await getAuthenticatedSupabase();
  if (!user)
    return Response.json({ message: "Authentication required." }, { status: 401 });

  const rawDomain = new URL(request.url).searchParams.get("domain") ?? "";
  const domain = normalizeDomain(rawDomain);
  if (!domain)
    return Response.json({ message: "Enter a valid domain name." }, { status: 422 });

  const [rdap, addresses] = await Promise.all([
    lookupRdap(domain),
    resolveAddresses(domain).catch(() => []),
  ]);
  const dnsResolved = addresses.length > 0;
  const publicAddress = addresses.find(isPublicAddress);
  const tlsResult = publicAddress
    ? await checkTls(domain, publicAddress)
    : { sslValid: false, sslExpiryDate: null };

  return Response.json({ ...rdap, dnsResolved, ...tlsResult });
}