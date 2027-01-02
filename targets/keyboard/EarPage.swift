import Foundation

enum EarPage {
  static let rate = 16_000
  static let address = URL(string: "https://keyboard.invalid/")!

  static let source = #"""
    <!doctype html><meta charset="utf-8"><script>
    const RATE = 16000, HEARS_AT_ONCE = 2048, ALONE_AFTER = 3000;
    const tell = (message) => webkit.messageHandlers.ear.postMessage(message);
    const pack = (samples) => btoa(String.fromCharCode(...new Uint8Array(samples.buffer, 0, samples.length * 2)));
    let hush = () => {};
    let lastBeat = 0;
    const beat = () => { lastBeat = performance.now(); };

    async function listen() {
      hush();
      let isOver = false, stream, sound, watch;
      const stop = () => {
        isOver = true;
        clearInterval(watch);
        stream?.getTracks().forEach((track) => track.stop());
        if (sound && sound.state !== "closed") sound.close();
        if (navigator.audioSession) navigator.audioSession.type = "auto";
      };
      const end = (reason) => {
        if (isOver) return;
        stop();
        tell({ type: "ended", reason });
      };
      hush = stop;
      try {
        if (navigator.audioSession) navigator.audioSession.type = "play-and-record";
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (isOver) return stop();
        stream.getAudioTracks()[0].onended = () => end("track");
        sound = new AudioContext();
        await sound.resume();
        if (isOver) return stop();
        sound.onstatechange = () => sound.state === "running" || end(sound.state);
        const step = sound.sampleRate / RATE;
        let at = 0, sum = 0, count = 0, mean = 0;
        const tap = sound.createScriptProcessor(HEARS_AT_ONCE, 1, 1);
        tap.onaudioprocess = ({ inputBuffer }) => {
          if (isOver) return;
          const heard = inputBuffer.getChannelData(0);
          const kept = new Int16Array(Math.ceil(heard.length / step) + 1);
          let length = 0, energy = 0;
          for (const sample of heard) {
            energy += sample * sample;
            sum += sample;
            count += 1;
            at += 1;
            while (at >= step) {
              at -= step;
              if (count) mean = sum / count;
              kept[length++] = Math.max(-1, Math.min(1, mean)) * 32767;
              sum = 0;
              count = 0;
            }
          }
          tell({ type: "sound", samples: pack(kept.subarray(0, length)), loudness: Math.sqrt(energy / heard.length) });
        };
        sound.createMediaStreamSource(stream).connect(tap);
        tap.connect(sound.destination);
        beat();
        watch = setInterval(() => performance.now() - lastBeat > ALONE_AFTER && end("alone"), 500);
        tell({ type: "open" });
      } catch (problem) {
        end(problem.name);
      }
    }

    addEventListener("pagehide", () => hush());
    tell({ type: "ready" });
    </script>
    """#
}
