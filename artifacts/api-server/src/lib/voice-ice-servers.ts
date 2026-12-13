export type VoiceIceServer = {
  urls: string[];
  username?: string;
  credential?: string;
};

const STUN_SERVER: VoiceIceServer = {
  urls: ["stun:stun.l.google.com:19302"],
};

export function getVoiceIceServers(): VoiceIceServer[] {
  const rawTurnUrls = process.env.VOICE_TURN_URLS?.trim();
  const username = process.env.VOICE_TURN_USERNAME?.trim();
  const credential = process.env.VOICE_TURN_CREDENTIAL?.trim();

  if (!rawTurnUrls && !username && !credential) return [STUN_SERVER];
  if (!rawTurnUrls || !username || !credential) {
    throw new Error(
      "VOICE_TURN_URLS, VOICE_TURN_USERNAME, and VOICE_TURN_CREDENTIAL must be configured together.",
    );
  }

  const urls = rawTurnUrls.split(",").map((url) => url.trim()).filter(Boolean);
  if (urls.length === 0 || urls.some((url) => !/^turns?:/i.test(url))) {
    throw new Error("VOICE_TURN_URLS must contain one or more TURN or TURNS URLs.");
  }

  return [
    STUN_SERVER,
    {
      urls,
      username,
      credential,
    },
  ];
}
