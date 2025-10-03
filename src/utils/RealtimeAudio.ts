export class AudioRecorder {
  private stream: MediaStream | null = null;
  public audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;

  constructor(private onAudioData: (audioData: Float32Array) => void) {}

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      // Don't force sample rate - use whatever the hardware provides
      this.audioContext = new AudioContext();
      
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
      
      this.processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        this.onAudioData(new Float32Array(inputData));
      };
      
      this.source.connect(this.processor);
      this.processor.connect(this.audioContext.destination);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      throw error;
    }
  }

  stop() {
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

export class RealtimeChat {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private audioEl: HTMLAudioElement;
  private recorder: AudioRecorder | null = null;
  private onMessageCallback: (message: any) => void;
  private onAudioLevelCallback: (level: number) => void;
  private audioAnalyser: AnalyserNode | null = null;
  private audioContext: AudioContext | null = null;
  private animationFrameId: number | null = null;
  private sessionConfigured: boolean = false;

  constructor(
    onMessage: (message: any) => void,
    onAudioLevel: (level: number) => void
  ) {
    this.audioEl = document.createElement("audio");
    this.audioEl.autoplay = true;
    this.onMessageCallback = onMessage;
    this.onAudioLevelCallback = onAudioLevel;
  }

  async init(supabaseUrl: string, supabaseKey: string) {
    try {
      console.log("Fetching ephemeral token...");
      
      // Get ephemeral token from our Supabase Edge Function
      const tokenResponse = await fetch(`${supabaseUrl}/functions/v1/realtime-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        console.error("Token fetch failed:", tokenResponse.status, errorText);
        throw new Error(`Failed to get token: ${tokenResponse.status}`);
      }

      const data = await tokenResponse.json();
      console.log("Token response received:", data.object);
      
      if (!data.client_secret?.value) {
        console.error("No client_secret in response:", data);
        throw new Error("Failed to get ephemeral token");
      }

      const EPHEMERAL_KEY = data.client_secret.value;
      console.log("Got ephemeral token, expires at:", data.client_secret.expires_at);

      // Create peer connection
      console.log("Creating RTCPeerConnection...");
      this.pc = new RTCPeerConnection();

      // Add connection state monitoring
      this.pc.onconnectionstatechange = () => {
        console.log("Connection state:", this.pc?.connectionState);
      };

      this.pc.oniceconnectionstatechange = () => {
        console.log("ICE connection state:", this.pc?.iceConnectionState);
      };

      this.pc.onicegatheringstatechange = () => {
        console.log("ICE gathering state:", this.pc?.iceGatheringState);
      };

      // Set up remote audio with analyser
      this.pc.ontrack = e => {
        console.log("Remote track received:", e.streams.length, "streams");
        this.audioEl.srcObject = e.streams[0];
        
        // Create audio analyser for visualization
        if (!this.audioContext) {
          this.audioContext = new AudioContext();
        }
        
        const source = this.audioContext.createMediaStreamSource(e.streams[0]);
        this.audioAnalyser = this.audioContext.createAnalyser();
        this.audioAnalyser.fftSize = 256;
        source.connect(this.audioAnalyser);
        
        // Start monitoring audio levels
        this.monitorAudioLevel();
      };

      // Add local audio track
      console.log("Requesting microphone access...");
      const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log("Got microphone access, adding track...");
      this.pc.addTrack(ms.getTracks()[0]);

      // Set up data channel
      console.log("Creating data channel...");
      this.dc = this.pc.createDataChannel("oai-events");
      
      this.dc.addEventListener("open", () => {
        console.log("Data channel opened - waiting for session.created event");
      });
      
      this.dc.addEventListener("close", () => {
        console.log("Data channel closed");
      });
      
      this.dc.addEventListener("error", (error) => {
        console.error("Data channel error:", error);
      });
      
      this.dc.addEventListener("message", (e) => {
        const event = JSON.parse(e.data);
        console.log("Received event:", event.type);
        
        // Configure session after receiving session.created
        if (event.type === 'session.created' && !this.sessionConfigured && this.dc) {
          console.log("Session created, sending configuration...");
          this.sessionConfigured = true;
          
          // Configure the session with proper VAD and audio settings
          this.dc.send(JSON.stringify({
            type: 'session.update',
            session: {
              modalities: ['text', 'audio'],
              voice: 'alloy',
              input_audio_format: 'pcm16',
              output_audio_format: 'pcm16',
              input_audio_transcription: {
                model: 'whisper-1'
              },
              turn_detection: {
                type: 'server_vad',
                threshold: 0.5,
                prefix_padding_ms: 300,
                silence_duration_ms: 1800
              },
              temperature: 0.8,
              max_response_output_tokens: 'inf'
            }
          }));
          
          console.log("Session configured, triggering AI to speak first...");
        }
        
        // After session is updated, trigger AI to speak first
        if (event.type === 'session.updated' && this.dc) {
          console.log("Session updated, requesting AI response...");
          
          // Just request a response without any user message
          // The AI will use its instructions to start the conversation
          this.dc.send(JSON.stringify({
            type: 'response.create'
          }));
        }
        
        this.onMessageCallback(event);
      });

      // Create and set local description
      console.log("Creating offer...");
      const offer = await this.pc.createOffer();
      console.log("Setting local description...");
      await this.pc.setLocalDescription(offer);
      console.log("Local description set");

      // Connect to OpenAI's Realtime API
      const baseUrl = "https://api.openai.com/v1/realtime";
      const model = "gpt-4o-realtime-preview-2024-12-17";
      
      console.log("Connecting to OpenAI Realtime API...");
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${EPHEMERAL_KEY}`,
          "Content-Type": "application/sdp"
        },
      });

      console.log("OpenAI response status:", sdpResponse.status);

      if (!sdpResponse.ok) {
        const errorText = await sdpResponse.text();
        console.error("OpenAI API error:", sdpResponse.status, errorText);
        throw new Error(`Failed to connect to OpenAI: ${sdpResponse.status}`);
      }

      const answerSdp = await sdpResponse.text();
      console.log("Got answer from OpenAI, setting remote description...");
      
      const answer = {
        type: "answer" as RTCSdpType,
        sdp: answerSdp,
      };
      
      await this.pc.setRemoteDescription(answer);
      console.log("Remote description set - WebRTC connection established");

      // Start recording
      console.log("Starting audio recorder...");
      this.recorder = new AudioRecorder((audioData) => {
        if (this.dc?.readyState === 'open') {
          this.dc.send(JSON.stringify({
            type: 'input_audio_buffer.append',
            audio: this.encodeAudioData(audioData)
          }));
        } else {
          console.warn("Data channel not open, current state:", this.dc?.readyState);
        }
      });
      await this.recorder.start();
      console.log("Audio recorder started successfully!");

    } catch (error) {
      console.error("Error initializing chat:", error);
      if (error instanceof Error) {
        console.error("Error details:", error.message, error.stack);
      }
      throw error;
    }
  }

  private monitorAudioLevel() {
    if (!this.audioAnalyser) return;

    const bufferLength = this.audioAnalyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const checkLevel = () => {
      if (!this.audioAnalyser) return;
      
      this.audioAnalyser.getByteFrequencyData(dataArray);
      
      // Calculate average volume
      const sum = dataArray.reduce((a, b) => a + b, 0);
      const average = sum / bufferLength;
      const normalizedLevel = average / 255; // Normalize to 0-1
      
      this.onAudioLevelCallback(normalizedLevel);
      
      this.animationFrameId = requestAnimationFrame(checkLevel);
    };

    checkLevel();
  }

  private encodeAudioData(float32Array: Float32Array): string {
    // Resample to 24kHz if needed (OpenAI requires 24kHz PCM16)
    const targetSampleRate = 24000;
    const sourceSampleRate = this.recorder?.audioContext?.sampleRate || 48000;
    
    let resampledData = float32Array;
    if (sourceSampleRate !== targetSampleRate) {
      const ratio = targetSampleRate / sourceSampleRate;
      const newLength = Math.round(float32Array.length * ratio);
      resampledData = new Float32Array(newLength);
      
      for (let i = 0; i < newLength; i++) {
        const srcIndex = i / ratio;
        const srcIndexFloor = Math.floor(srcIndex);
        const srcIndexCeil = Math.min(srcIndexFloor + 1, float32Array.length - 1);
        const fraction = srcIndex - srcIndexFloor;
        
        resampledData[i] = float32Array[srcIndexFloor] * (1 - fraction) + 
                          float32Array[srcIndexCeil] * fraction;
      }
    }
    
    // Convert to PCM16
    const int16Array = new Int16Array(resampledData.length);
    for (let i = 0; i < resampledData.length; i++) {
      const s = Math.max(-1, Math.min(1, resampledData[i]));
      int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    
    const uint8Array = new Uint8Array(int16Array.buffer);
    let binary = '';
    const chunkSize = 0x8000;
    
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
      const chunk = uint8Array.subarray(i, Math.min(i + chunkSize, uint8Array.length));
      binary += String.fromCharCode.apply(null, Array.from(chunk));
    }
    
    return btoa(binary);
  }

  disconnect() {
    console.log("Disconnecting...");
    
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    
    this.recorder?.stop();
    this.dc?.close();
    this.pc?.close();
    
    if (this.audioContext) {
      this.audioContext.close();
    }
    
    this.audioEl.srcObject = null;
  }
}
