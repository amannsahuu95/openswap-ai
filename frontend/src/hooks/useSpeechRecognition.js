import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from '../utils/api';

const TRANSCRIBE_ENDPOINT = apiUrl('/api/ai/transcribe');

const getSpeechRecognitionCtor = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const getMediaRecorderSupport = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
};

const pickRecorderMimeType = () => {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const type of candidates) {
    try {
      if (typeof window.MediaRecorder.isTypeSupported !== 'function'
        || window.MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    } catch {
      // Ignore unsupported codec probes
    }
  }
  return '';
};

const releaseStream = (stream) => {
  if (!stream || typeof stream.getTracks !== 'function') return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore track stop errors
    }
  });
};

/**
 * Hands-free voice input with a universal MediaRecorder fallback.
 *
 * 1. Tries the browser's native Web Speech API first (`en-IN` for English/Hindi/Hinglish).
 * 2. If SpeechRecognition is unsupported or emits ANY error (network, not-allowed, no-speech,
 *    service-not-allowed, etc.), it immediately records audio with getUserMedia + MediaRecorder
 *    instead. A toast is only surfaced if the microphone itself cannot be opened.
 * 3. When recording stops, the blob is uploaded to POST /api/ai/transcribe (Gemini) and
 *    the resulting text is delivered through `onFinal` to auto-trigger search / Ask AI.
 *
 * Callbacks:
 * - `onInterim(text)`: live transcript while the user is speaking (native speech mode).
 * - `onFinal(text)`: final transcript, auto-fires when the user finishes speaking/transcribing.
 * - `onError(code, detail?)`: unsupported browser, denied permission, failed transcription, etc.
 */
export default function useSpeechRecognition({ onInterim, onFinal, onError, lang = 'en-IN' } = {}) {
  const [supported, setSupported] = useState(() => Boolean(getSpeechRecognitionCtor() || getMediaRecorderSupport()));
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [usingRecorder, setUsingRecorder] = useState(false);

  const recognitionRef = useRef(null);
  const recorderSessionRef = useRef(null);
  const transcribeAbortRef = useRef(null);
  const callbacksRef = useRef({ onInterim, onFinal, onError });
  const finalTextRef = useRef('');
  const interimTextRef = useRef('');
  const hadErrorRef = useRef(false);
  const cancelledRef = useRef(false);

  callbacksRef.current = { onInterim, onFinal, onError };

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor() || getMediaRecorderSupport()));
  }, []);

  const transcribeBlob = useCallback(async (blob) => {
    if (!blob || blob.size === 0) {
      callbacksRef.current.onError?.('no-speech');
      return;
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    transcribeAbortRef.current = controller;
    setTranscribing(true);
    try {
      const mime = blob.type || 'audio/webm';
      const ext = mime.includes('mp4') || mime.includes('m4a')
        ? 'm4a'
        : mime.includes('ogg') ? 'ogg' : 'webm';
      const formData = new FormData();
      formData.append('audio', blob, `voice-recording.${ext}`);
      const res = await fetch(TRANSCRIBE_ENDPOINT, {
        method: 'POST',
        body: formData,
        signal: controller?.signal
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (controller?.signal?.aborted || cancelledRef.current) return;
      if (!res.ok) {
        const detail = data?.error || data?.message;
        callbacksRef.current.onError?.(
          'transcription-failed',
          typeof detail === 'string' && detail.trim() ? detail.trim() : undefined
        );
        return;
      }
      const text = String(data?.transcription || data?.text || '').replace(/\s+/g, ' ').trim();
      if (!text) {
        callbacksRef.current.onError?.('no-speech');
        return;
      }
      callbacksRef.current.onFinal?.(text);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      callbacksRef.current.onError?.('transcribe-network');
    } finally {
      if (transcribeAbortRef.current === controller) transcribeAbortRef.current = null;
      setTranscribing(false);
    }
  }, []);

  const startRecorder = useCallback(async () => {
    if (!getMediaRecorderSupport()) {
      setListening(false);
      setUsingRecorder(false);
      callbacksRef.current.onError?.('unsupported');
      return;
    }
    cancelledRef.current = false;
    setUsingRecorder(true);
    setListening(true);

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });
    } catch (err) {
      setListening(false);
      setUsingRecorder(false);
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        callbacksRef.current.onError?.('not-allowed');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError'
        || name === 'NotReadableError' || name === 'OverconstrainedError') {
        callbacksRef.current.onError?.('audio-capture');
      } else {
        callbacksRef.current.onError?.('recorder-failed');
      }
      return;
    }

    if (cancelledRef.current) {
      releaseStream(stream);
      setListening(false);
      setUsingRecorder(false);
      return;
    }

    try {
      const MediaRecorderCtor = window.MediaRecorder;
      const preferredMime = pickRecorderMimeType();
      let recorder;
      try {
        recorder = preferredMime
          ? new MediaRecorderCtor(stream, { mimeType: preferredMime })
          : new MediaRecorderCtor(stream);
      } catch {
        recorder = new MediaRecorderCtor(stream);
      }

      const chunks = [];
      const session = {
        recorder,
        stream,
        chunks,
        mimeType: recorder.mimeType || preferredMime || 'audio/webm',
        cancelled: false,
        failed: false
      };

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        session.failed = true;
        releaseStream(session.stream);
        if (recorderSessionRef.current === session) recorderSessionRef.current = null;
        setListening(false);
        setUsingRecorder(false);
        callbacksRef.current.onError?.('recorder-failed');
      };
      recorder.onstop = () => {
        releaseStream(session.stream);
        if (recorderSessionRef.current === session) recorderSessionRef.current = null;
        setListening(false);
        setUsingRecorder(false);
        if (session.cancelled || session.failed || cancelledRef.current) return;
        const blob = new Blob(chunks, { type: session.mimeType });
        transcribeBlob(blob);
      };

      recorderSessionRef.current = session;
      recorder.start();
      setListening(true);
    } catch {
      releaseStream(stream);
      recorderSessionRef.current = null;
      setListening(false);
      setUsingRecorder(false);
      callbacksRef.current.onError?.('recorder-failed');
    }
  }, [transcribeBlob]);

  const cancel = useCallback(() => {
    cancelledRef.current = true;

    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try {
        recognition.abort();
      } catch {
        // Ignore browser abort errors
      }
    }

    const session = recorderSessionRef.current;
    recorderSessionRef.current = null;
    if (session) {
      session.cancelled = true;
      try {
        if (session.recorder.state !== 'inactive') {
          if (typeof session.recorder.abort === 'function') session.recorder.abort();
          else session.recorder.stop();
        }
      } catch {
        // Ignore recorder abort errors
      }
      releaseStream(session.stream);
    }

    const controller = transcribeAbortRef.current;
    transcribeAbortRef.current = null;
    if (controller) {
      try {
        controller.abort();
      } catch {
        // Ignore abort errors
      }
    }

    setListening(false);
    setTranscribing(false);
    setUsingRecorder(false);
  }, []);

  const stop = useCallback(() => {
    const session = recorderSessionRef.current;
    if (session) {
      setListening(false);
      try {
        if (session.recorder.state !== 'inactive') {
          session.recorder.stop();
        } else {
          setUsingRecorder(false);
        }
      } catch {
        recorderSessionRef.current = null;
        releaseStream(session.stream);
        setUsingRecorder(false);
        callbacksRef.current.onError?.('recorder-failed');
      }
      return;
    }

    const recognition = recognitionRef.current;
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        setListening(false);
      }
      return;
    }

    // Recorder may still be waiting for the microphone permission prompt.
    cancelledRef.current = true;
    setListening(false);
    setUsingRecorder(false);
  }, []);

  const start = useCallback(
    (activeLang) => {
      const SpeechRecognitionCtor = getSpeechRecognitionCtor();

      // No native SpeechRecognition (or blocked): go straight to audio recording.
      if (!SpeechRecognitionCtor) {
        if (getMediaRecorderSupport()) {
          startRecorder();
        } else {
          callbacksRef.current.onError?.('unsupported');
        }
        return false;
      }

      if (recognitionRef.current) {
        cancelledRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore browser abort errors
        }
        recognitionRef.current = null;
      }

      finalTextRef.current = '';
      interimTextRef.current = '';
      hadErrorRef.current = false;
      cancelledRef.current = false;

      let recognition;
      try {
        recognition = new SpeechRecognitionCtor();
      } catch {
        if (getMediaRecorderSupport()) startRecorder();
        else callbacksRef.current.onError?.('unsupported');
        return false;
      }

      recognition.lang = activeLang || lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (recognitionRef.current === recognition) setListening(true);
      };

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result?.[0]?.transcript || '';
          if (result.isFinal) finalChunk += transcript;
          else interim += transcript;
        }
        if (finalChunk) {
          finalTextRef.current = `${finalTextRef.current}${finalChunk}`;
        }
        interimTextRef.current = interim;
        const combined = `${finalTextRef.current}${interim}`.replace(/\s+/g, ' ').trimStart();
        callbacksRef.current.onInterim?.(combined);
      };

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
        const errorCode = event?.error || 'unknown';
        if (errorCode === 'aborted' && cancelledRef.current) return;
        hadErrorRef.current = true;
        recognitionRef.current = null;
        setListening(false);
        if (getMediaRecorderSupport()) {
          startRecorder();
          return;
        }
        callbacksRef.current.onError?.(errorCode);
      };

      recognition.onend = () => {
        // Ignore stale sessions (superseded, errored, or cancelled); only the active one finishes here.
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setListening(false);
        if (hadErrorRef.current || cancelledRef.current) return;
        const transcript = `${finalTextRef.current}${interimTextRef.current}`
          .replace(/\s+/g, ' ')
          .trim();
        if (!transcript) {
          callbacksRef.current.onError?.('no-speech');
          return;
        }
        callbacksRef.current.onFinal?.(transcript);
      };

      recognitionRef.current = recognition;
      setUsingRecorder(false);
      setListening(true);
      try {
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setListening(false);
        if (getMediaRecorderSupport()) {
          startRecorder();
        } else {
          callbacksRef.current.onError?.('start-failed');
        }
        return false;
      }
      return true;
    },
    [lang, startRecorder]
  );

  useEffect(
    () => () => {
      cancelledRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore browser abort errors
        }
        recognitionRef.current = null;
      }
      const session = recorderSessionRef.current;
      recorderSessionRef.current = null;
      if (session) {
        session.cancelled = true;
        try {
          if (session.recorder.state !== 'inactive') session.recorder.stop();
        } catch {
          // Ignore recorder stop errors
        }
        releaseStream(session.stream);
      }
      if (transcribeAbortRef.current) {
        try {
          transcribeAbortRef.current.abort();
        } catch {
          // Ignore abort errors
        }
        transcribeAbortRef.current = null;
      }
    },
    []
  );

  return { supported, listening, transcribing, usingRecorder, start, stop, cancel };
}
