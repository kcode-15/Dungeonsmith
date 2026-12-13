export type VoiceIceServer = {
  urls: string[];
  username?: string;
  credential?: string;
};

const STUN_SERVER: VoiceIceServer = {
  urls: ["stun:stun.l.google.com:19302"],
};

const TURN_CREDENTIAL_TTL_SECONDS = 86_400;
const CLOUDFLARE_TURN_API = "https://rtc.live.cloudflare.com/v1/turn/keys";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseIceServer(value: unknown): VoiceIceServer {
  if (!isRecord(value)) {
    throw new Error("Cloudflare returned an invalid ICE server.");
  }

  const rawUrls = value.urls;
  const urls =
    typeof rawUrls === "string"
      ? [rawUrls]
      : Array.isArray(rawUrls) &&
          rawUrls.every((url): url is string => typeof url === "string")
        ? rawUrls
        : null;
  if (!urls?.length || urls.some((url) => !url.trim())) {
    throw new Error("Cloudflare returned an invalid ICE server URL.");
  }

  const iceServer: VoiceIceServer = { urls };
  if (value.username !== undefined) {
    if (typeof value.username !== "string") {
      throw new Error("Cloudflare returned an invalid ICE server username.");
    }
    iceServer.username = value.username;
  }
  if (value.credential !== undefined) {
    if (typeof value.credential !== "string") {
      throw new Error("Cloudflare returned an invalid ICE server credential.");
    }
    iceServer.credential = value.credential;
  }
  return iceServer;
}

export async function getVoiceIceServers(): Promise<VoiceIceServer[]> {
  const keyId = process.env.CLOUDFLARE_TURN_KEY_ID?.trim();
  const keySecret = process.env.CLOUDFLARE_TURN_KEY_SECRET?.trim();

  if (!keyId && !keySecret) return [STUN_SERVER];
  if (!keyId || !keySecret) {
    throw new Error(
      "CLOUDFLARE_TURN_KEY_ID and CLOUDFLARE_TURN_KEY_SECRET must be configured together.",
    );
  }

  const response = await fetch(
    `${CLOUDFLARE_TURN_API}/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${keySecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ttl: TURN_CREDENTIAL_TTL_SECONDS }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    throw new Error(
      `Cloudflare TURN credential generation failed with HTTP ${response.status}.`,
    );
  }

  const body: unknown = await response.json();
  if (!isRecord(body) || !Array.isArray(body.iceServers)) {
    throw new Error("Cloudflare returned an invalid ICE server response.");
  }

  const iceServers = body.iceServers.map(parseIceServer);
  if (iceServers.length === 0) {
    throw new Error("Cloudflare returned no ICE servers.");
  }
  return iceServers;
}
