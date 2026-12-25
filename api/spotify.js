// The access token lasts an hour, so a warm instance reuses it instead of asking Spotify for a new one on every poll
let cachedToken = null;
let cachedUntil = 0;

export default async function handler(req, res) {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;

  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    return res.status(500).json({ error: "Missing Spotify credentials in environment variables" });
  }

  const basic = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64');
  
  const getAccessToken = async () => {
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: SPOTIFY_REFRESH_TOKEN,
      }),
    });
    return response.json();
  };

  try {
    if (!cachedToken || Date.now() >= cachedUntil) {
      const { access_token, expires_in } = await getAccessToken();
      if (!access_token) throw new Error("No access token");
      cachedToken = access_token;
      // A minute early, so a token never expires between the check and the request
      cachedUntil = Date.now() + (Number(expires_in) || 3600) * 1000 - 60000;
    }
    const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: {
        Authorization: `Bearer ${cachedToken}`,
      },
    });
    // A revoked token is dropped, so the next poll asks for a new one
    if (response.status === 401) cachedToken = null;

    res.setHeader("Cache-Control", "s-maxage=2, stale-while-revalidate=5");

    if (response.status === 204 || response.status > 400) {
      return res.status(200).json({ is_playing: false });
    }

    const song = await response.json();
    if (!song.item) {
      return res.status(200).json({ is_playing: false });
    }

    // Covers come in 640, 300 and 64 px; a file of his own has none
    const covers = song.item.album?.images || [];
    const cover = covers.find((image) => image.width <= 300) || covers[0];

    return res.status(200).json({
      is_playing: song.is_playing,
      title: song.item.name,
      artist: song.item.artists.map((_artist) => _artist.name).join(', '),
      albumImageUrl: cover ? cover.url : null,
      songUrl: song.item.external_urls.spotify,
      uri: song.item.uri,
      progress_ms: song.progress_ms,
      duration_ms: song.item.duration_ms,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
