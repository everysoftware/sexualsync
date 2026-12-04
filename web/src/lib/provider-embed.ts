// Use the provider's player rather than browser-loading server-resolved MP4s.
// This URL carries only the public clip id, never a room id or session token.
export function providerEmbedUrl(id: string): string {
  return /^[a-z0-9]+$/i.test(id)
    ? `https://www.redgifs.com/ifr/${id.toLowerCase()}?autoplay=1&muted=1`
    : "";
}
