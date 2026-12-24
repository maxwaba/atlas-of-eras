import { useCallback, useEffect, useRef, useState } from 'react';

const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Chrome can cut off an utterance after about 15 seconds, so each one stays short. */
const MAX_UTTERANCE_CHARS = 200;

/** Joins neighboring pieces until the next one would make the utterance too long. */
const pack = (pieces: string[]) =>
  pieces.reduce<string[]>((parts, piece) => {
    const last = parts.length - 1;
    if (last >= 0 && parts[last].length + piece.length <= MAX_UTTERANCE_CHARS) {
      parts[last] += piece;
    } else {
      parts.push(piece);
    }
    return parts;
  }, []);

/** Splits at sentence ends, and at commas or semicolons in a sentence that is too long. */
function splitForSpeech(text: string): string[] {
  // The space after the punctuation keeps `3.5` and `1,000` whole.
  const sentences = text.match(/[\s\S]+?(?:[.!?][”’")]*(?:\s+|$)|$)/g) ?? [text];
  return pack(
    sentences.flatMap((sentence) =>
      sentence.length <= MAX_UTTERANCE_CHARS
        ? [sentence]
        : pack(sentence.match(/[\s\S]+?(?:[,;:][”’")]*\s+|$)/g) ?? [sentence])
    )
  );
}

/**
 * Reads text aloud with the browser's built-in voices. Speech stops when `resetKey`
 * changes and when the component unmounts.
 */
export function useNarration(text: string, resetKey: string) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  // Holding the utterances also keeps browsers from discarding them before `end` fires.
  const queueRef = useRef<SpeechSynthesisUtterance[]>([]);

  const stop = useCallback(() => {
    if (queueRef.current.length === 0) return;
    queueRef.current = [];
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    if (!isSupported) return;
    // Speech can outlive the page that started it.
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      stop();
    };
  }, [resetKey, stop]);

  const toggle = useCallback(() => {
    if (queueRef.current.length > 0) {
      stop();
      return;
    }
    const queue = splitForSpeech(text.replace(/\s*➔\s*/g, ' to ')).map((part) => {
      const utterance = new SpeechSynthesisUtterance(part);
      utterance.lang = 'en-US';
      return utterance;
    });
    // `cancel()` reports an error on every utterance, so ignore events from an old queue.
    const finish = () => {
      if (queueRef.current === queue) stop();
    };
    queue.forEach((utterance) => (utterance.onerror = finish));
    queue[queue.length - 1].onend = finish;
    queueRef.current = queue;
    setIsSpeaking(true);
    queue.forEach((utterance) => window.speechSynthesis.speak(utterance));
  }, [text, stop]);

  return { isSupported, isSpeaking, toggle };
}
