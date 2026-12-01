export async function readEaJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", Referer: "https://www.ea.com/" },
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`EA returned HTTP ${response.status} for ${new URL(url).pathname}.`);
  }
  return response.json();
}
