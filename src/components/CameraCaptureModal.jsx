import { useEffect, useRef, useState } from 'react'
import { Camera, Check, Flashlight, Loader2, RefreshCw, RotateCcw, Upload } from 'lucide-react'
import { Modal } from './ui'

export default function CameraCaptureModal({
  open,
  onClose,
  onCapture,
  title = 'Câmera',
  hint = 'Enquadre a receita bem iluminada e mantenha o celular firme.',
}) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const nativeCamRef = useRef(null)
  const galleryRef = useRef(null)

  const [facingMode, setFacingMode] = useState('environment')
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [captured, setCaptured] = useState(null) // { url, file }

  const stopStream = () => {
    const s = streamRef.current
    if (s) {
      s.getTracks().forEach((t) => {
        try { t.stop() } catch { /* ignore */ }
      })
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  const supported = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

  useEffect(() => {
    if (!open || captured || !supported) {
      stopStream()
      return
    }

    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) { setStarting(true); setError(''); setTorchOn(false); setTorchSupported(false) }
    })

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        const track = stream.getVideoTracks()[0]
        const caps = track?.getCapabilities?.()
        setTorchSupported(Boolean(caps?.torch))
        setTorchOn(false)
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play?.().catch(() => {})
        }
      })
      .catch((err) => {
        if (cancelled) return
        const msg = err?.name === 'NotAllowedError'
          ? 'Permissão da câmera negada. Libere nas configurações do navegador ou abra a câmera nativa abaixo.'
          : err?.name === 'NotFoundError'
            ? 'Nenhuma câmera encontrada neste aparelho. Você pode escolher uma foto da galeria.'
            : 'Não foi possível abrir a câmera ao vivo. Tente usar a câmera nativa do celular abaixo.'
        setError(msg)
      })
      .finally(() => {
        if (!cancelled) setStarting(false)
      })

    return () => {
      cancelled = true
      stopStream()
    }
  }, [open, facingMode, captured, supported])

  useEffect(() => {
    return () => {
      if (captured?.url) URL.revokeObjectURL(captured.url)
    }
  }, [captured])

  const handleClose = () => {
    stopStream()
    if (captured?.url) URL.revokeObjectURL(captured.url)
    setCaptured(null)
    setError('')
    onClose()
  }

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0]
    if (!track || !torchSupported) return
    const next = !torchOn
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] })
      setTorchOn(next)
    } catch {
      /* ignore unsupported runtime torch */
    }
  }

  const snap = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth || !v.videoHeight) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `receita-${Date.now()}.jpg`, { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)
        setCaptured({ file, url })
      },
      'image/jpeg',
      0.92,
    )
  }

  const retake = () => {
    if (captured?.url) URL.revokeObjectURL(captured.url)
    setCaptured(null)
  }

  const confirmPhoto = () => {
    if (!captured?.file) return
    const f = captured.file
    if (captured.url) URL.revokeObjectURL(captured.url)
    setCaptured(null)
    stopStream()
    onCapture(f)
    onClose()
  }

  const pickFallbackFile = (file) => {
    if (!file) return
    stopStream()
    onCapture(file)
    onClose()
  }

  const displayError = !supported ? 'Este navegador não liberou a câmera ao vivo. Use a câmera nativa do celular abaixo.' : error

  return (
    <Modal open={open} onClose={handleClose} wide title={title} description={hint}>
      <div className="space-y-4">
        <div className="relative rounded-3xl overflow-hidden bg-black aspect-[4/3] sm:aspect-video flex items-center justify-center border border-line">
          {captured ? (
            <img src={captured.url} alt="Foto capturada" className="w-full h-full object-contain bg-black" />
          ) : displayError ? (
            <div className="p-6 text-center text-white/90 space-y-3 max-w-md">
              <Camera className="w-10 h-10 mx-auto text-white/70" />
              <p className="text-sm leading-relaxed">{displayError}</p>
            </div>
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {starting && (
                <div className="absolute inset-0 bg-black/60 text-white flex items-center justify-center gap-2 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin" /> Abrindo câmera…
                </div>
              )}
              {!starting && (
                <div className="pointer-events-none absolute inset-6 sm:inset-8 border-2 border-dashed border-white/55 rounded-2xl" />
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {captured ? (
            <>
              <button type="button" onClick={retake} className="btn-outline flex-1">
                <RotateCcw className="w-4 h-4" /> Tirar outra
              </button>
              <button type="button" onClick={confirmPhoto} className="btn-primary flex-1">
                <Check className="w-4 h-4" /> Usar esta foto
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {!displayError && (
                  <button
                    type="button"
                    onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                    className="btn-outline btn-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Trocar câmera
                  </button>
                )}
                {!displayError && torchSupported && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`btn btn-sm ${torchOn ? 'bg-accent text-white' : 'border border-line bg-surface text-brand hover:bg-muted'}`}
                  >
                    <Flashlight className="w-3.5 h-3.5" /> {torchOn ? 'Flash ligado' : 'Flash'}
                  </button>
                )}
                <button type="button" onClick={() => nativeCamRef.current?.click()} className="btn-outline btn-sm">
                  <Camera className="w-3.5 h-3.5" /> Câmera nativa
                </button>
                <button type="button" onClick={() => galleryRef.current?.click()} className="btn-outline btn-sm">
                  <Upload className="w-3.5 h-3.5" /> Galeria
                </button>
              </div>
              {!displayError && (
                <button
                  type="button"
                  onClick={snap}
                  disabled={starting}
                  className="btn-primary px-6 w-full sm:w-auto"
                >
                  <Camera className="w-4 h-4" /> Capturar foto
                </button>
              )}
            </>
          )}
        </div>

        <input
          ref={nativeCamRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => { pickFallbackFile(e.target.files?.[0]); e.target.value = '' }}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => { pickFallbackFile(e.target.files?.[0]); e.target.value = '' }}
        />
      </div>
    </Modal>
  )
}
