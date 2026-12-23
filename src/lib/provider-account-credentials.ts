import { encryptProviderCredential } from "@/lib/provider-credentials";

type ExistingAccount = Record<string, unknown>;
type AccountValues = Record<string, unknown>;

type CredentialWrite = {
  connectionType: "Manual" | "API";
  api_token: string | null;
  api_key: string | null;
  api_secret: string | null;
};

function nonEmpty(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

export function prepareProviderAccountCredentialWrite(
  values: AccountValues,
  existing?: ExistingAccount,
): { data?: CredentialWrite; message?: string } {
  const connection = String(
    values.connection ?? existing?.connection_type ?? "Manual",
  ).toLowerCase();
  if (connection === "manual") {
    return {
      data: {
        connectionType: "Manual",
        api_token: null,
        api_key: null,
        api_secret: null,
      },
    };
  }
  if (connection !== "api") {
    return { message: "Choose Manual or API for the connection type." };
  }

  const provider = String(values.provider ?? existing?.provider ?? "");
  const existingProvider = String(existing?.provider ?? "");
  const canReuse =
    existing?.connection_type?.toString().toLowerCase() === "api" &&
    provider.toLowerCase() === existingProvider.toLowerCase();
  const getCredential = (inputKey: string, storedKey: string) => {
    const incoming = nonEmpty(values[inputKey]);
    if (incoming) return encryptProviderCredential(incoming);
    return canReuse ? nonEmpty(existing?.[storedKey]) : null;
  };

  let apiToken: string | null = null;
  let apiKey: string | null = null;
  let apiSecret: string | null = null;
  if (provider.toLowerCase() === "cloudflare") {
    apiToken = getCredential("apiToken", "api_token");
    if (!apiToken) {
      return { message: "Enter an API token for this Cloudflare account." };
    }
  } else if (provider.toLowerCase() === "godaddy") {
    apiKey = getCredential("apiKey", "api_key");
    apiSecret = getCredential("apiSecret", "api_secret");
    if (!apiKey || !apiSecret) {
      return {
        message: `Enter both API credentials for this ${provider} account.`,
      };
    }
  } else {
    return {
      message: "API connections are supported for Cloudflare and GoDaddy.",
    };
  }

  return {
    data: {
      connectionType: "API",
      api_token: apiToken,
      api_key: apiKey,
      api_secret: apiSecret,
    },
  };
}
