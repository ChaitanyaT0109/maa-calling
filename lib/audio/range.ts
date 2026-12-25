/**
 * Serves a clip the way audio players ask for it. Phones, Safari above all,
 * request part of a file ("Range: bytes=0-1") and will not play a clip from a
 * server that cannot answer that.
 */
export function serveClip(data: Uint8Array, type: string, range: string | null): Response {
  const total = data.byteLength;
  const base = {
    "content-type": type,
    "accept-ranges": "bytes",
    "cache-control": "private, max-age=3600",
  };
  const asked = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (!asked || (asked[1] === "" && asked[2] === "")) {
    return new Response(new Uint8Array(data), {
      headers: { ...base, "content-length": String(total) },
    });
  }

  // "bytes=-500" means the last 500 bytes; "bytes=500-" means from 500 to the end.
  const start = asked[1] === "" ? Math.max(0, total - Number(asked[2])) : Number(asked[1]);
  const end =
    asked[1] === "" || asked[2] === "" ? total - 1 : Math.min(Number(asked[2]), total - 1);
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { ...base, "content-range": `bytes */${total}` },
    });
  }
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: 206,
    headers: {
      ...base,
      "content-range": `bytes ${start}-${end}/${total}`,
      "content-length": String(end - start + 1),
    },
  });
}
