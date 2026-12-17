// Router hash sederhana (#/orders) — tanpa dependensi tambahan,
// aman untuk hosting statis / sub-folder.
import { useEffect, useState } from 'react'

const parse = () => {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, query = ''] = raw.split('?')
  return { path: path || '/', params: new URLSearchParams(query) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => {
      setRoute(parse())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const navigate = (to) => {
  window.location.hash = to
}

export const Link = ({ to, children, ...rest }) => (
  <a href={'#' + to} {...rest}>
    {children}
  </a>
)
