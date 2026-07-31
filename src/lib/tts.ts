class TTSService {
  private synth: SpeechSynthesis | null = null;
  private queue: string[] = [];
  private isSpeaking = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  public speak(text: string) {
    if (!this.synth) return;

    this.queue.push(text);
    this.processQueue();
  }

  private processQueue() {
    if (this.isSpeaking || this.queue.length === 0 || !this.synth) return;

    const textToSpeak = this.queue.shift();
    if (!textToSpeak) return;

    this.isSpeaking = true;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.lang = 'en-US';

    utterance.onend = () => {
      this.isSpeaking = false;
      this.processQueue();
    };

    utterance.onerror = () => {
      this.isSpeaking = false;
      this.processQueue();
    };

    try {
      this.synth.speak(utterance);
    } catch (e) {
      console.error('Speech synthesis failed:', e);
      this.isSpeaking = false;
    }
  }

  public cancel() {
    if (this.synth) {
      this.synth.cancel();
      this.queue = [];
      this.isSpeaking = false;
    }
  }
}

export const tts = new TTSService();
