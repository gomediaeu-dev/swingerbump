'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'

export default function VerifyFacePage() {
  const router = useRouter()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loading, setLoading] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [captured, setCaptured] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Initializing camera...')

  async function startCamera() {
    try {
      setError('')
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
      setStatus('Camera ready. Position your face and click Capture.')
    } catch (err) {
      setError('Unable to access camera.')
      console.error(err)
    }
  }

  function captureFrame() {
    if (!videoRef.current || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    if (!ctx) return
    canvasRef.current.width = videoRef.current.videoWidth
    canvasRef.current.height = videoRef.current.videoHeight
    ctx.drawImage(videoRef.current, 0, 0)
    setCaptured(true)
  }

  async function submitVerification() {
    if (!canvasRef.current) return
    setLoading(true)
    setStatus('Verifying...')

    try {
      const imageData = canvasRef.current.toDataURL('image/jpeg')
      const res = await fetch('/api/verify-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageData }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.message || 'Failed')
        setCaptured(false)
        return
      }

      setStatus('Verified! Redirecting...')
      router.push('/app/onboarding')
    } catch (err) {
      setError('Error. Try again.')
      setCaptured(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2">NEXUS</h1>
        <p className="text-gray-400">Verify Your Identity</p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-2xl font-bold text-white">Face Verification</h2>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            {!captured ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full rounded-lg bg-black aspect-video"
                />
                <Button
                  onClick={stream ? captureFrame : startCamera}
                  variant="primary"
                  size="lg"
                  className="w-full"
                >
                  {stream ? 'Capture' : 'Start Camera'}
                </Button>
              </>
            ) : (
              <>
                <canvas ref={canvasRef} className="w-full rounded-lg hidden" />
                <div className="bg-black rounded-lg aspect-video flex items-center justify-center text-white text-sm">
                  Photo captured
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={() => setCaptured(false)} variant="secondary">
                    Retake
                  </Button>
                  <Button
                    onClick={submitVerification}
                    variant="primary"
                    disabled={loading}
                  >
                    {loading ? 'Verifying...' : 'Verify'}
                  </Button>
                </div>
              </>
            )}

            {error && (
              <div className="bg-red-600/20 border border-red-600 text-red-200 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <p className="text-gray-400 text-xs text-center">{status}</p>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
