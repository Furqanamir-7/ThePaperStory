import { useState } from 'react'
import { useInView } from '../hooks/useInView'
import { subscribeNewsletterToSupabase } from '../utils/supabase'
import { trackStoreEvent } from '../utils/analytics'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Newsletter() {
  const [ref, isVisible] = useInView()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'success' | 'already'
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'loading') return

    const trimmed = email.trim()
    if (!trimmed) {
      setError('Please enter your email address.')
      return
    }
    if (!EMAIL_RE.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }

    setError('')
    setStatus('loading')

    try {
      const result = await subscribeNewsletterToSupabase(trimmed)
      if (!result?.success) {
        const msg = String(result?.error || '')
        if (/duplicate|already|23505/i.test(msg)) {
          setStatus('already')
          return
        }
        setStatus('idle')
        setError('Could not subscribe right now. Please try again in a moment.')
        return
      }
      trackStoreEvent('newsletter_signup')
      setStatus('success')
    } catch (err) {
      setStatus('idle')
      setError('Could not subscribe right now. Please try again in a moment.')
    }
  }

  return (
    <section className="gradient-section py-6 sm:py-16">
      <div
        ref={ref}
        className={`mx-auto max-w-2xl px-4 text-center sm:px-6 fade-in-up ${isVisible ? 'visible' : ''}`}
      >
        <h2 className="heading-light mb-3 text-2xl font-semibold sm:text-4xl">
          Join Our Story
        </h2>
        <p className="mb-8 text-sm text-white/90 sm:text-base">
          Be the first to know about new collections, wedding trends, and exclusive offers.
        </p>

        {status === 'success' || status === 'already' ? (
          <p className="rounded-full bg-white/20 px-6 py-3 text-white">
            {status === 'already' ? "You're already subscribed! ✨" : 'Thank you for subscribing! ✨'}
          </p>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-0">
              <input
                type="email"
                placeholder="Your email address"
                aria-label="Email address"
                aria-invalid={Boolean(error)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                className="min-h-[48px] flex-1 rounded-full border-0 bg-white/95 px-5 text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-white/50 focus:outline-none sm:rounded-r-none"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="min-h-[48px] rounded-full bg-paperstory-maroon-deep px-8 py-3 text-sm font-semibold tracking-wide text-white uppercase transition-all hover:bg-paperstory-maroon disabled:opacity-60 sm:rounded-l-none cursor-pointer"
              >
                {status === 'loading' ? 'Subscribing…' : 'Subscribe'}
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-2.5 text-xs font-medium text-white/95">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}
