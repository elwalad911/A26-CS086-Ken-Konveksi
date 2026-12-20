// URL Streamlit untuk dibuka di tab baru / layar penuh: hapus parameter embed.
export function publicStreamlitUrl(rawUrl) {
  try {
    const url = new URL(rawUrl)
    url.searchParams.delete('embed')
    return url.toString()
  } catch {
    return rawUrl
  }
}
