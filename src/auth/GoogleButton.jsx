import { useEffect, useRef, useState } from 'react'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
let gisPromise

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve()
  gisPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.onload = resolve
    script.onerror = () => {
      gisPromise = undefined
      reject(new Error('Could not load Google sign-in.'))
    }
    document.head.appendChild(script)
  })
  return gisPromise
}

// Renders Google's own "Sign in with Google" button. onCredential gets the ID token to send
// to the backend, which checks it against GOOGLE_CLIENT_ID.
export default function GoogleButton({ clientId, onCredential, onError }) {
  const ref = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadGoogleIdentity()
      .then(() => {
        if (cancelled || !ref.current) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => onCredential(response.credential),
        })
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          width: 320,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setFailed(true)
        onError?.(err)
      })
    return () => {
      cancelled = true
    }
  }, [clientId, onCredential, onError])

  if (failed) return <p className="error small">Google sign-in could not load.</p>
  return <div ref={ref} className="google-button" />
}
