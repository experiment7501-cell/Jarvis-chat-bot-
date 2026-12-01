export interface HardwareToolResult {
  response: Record<string, unknown>;
  inlineImageBase64?: string;
}

export async function captureCameraSnapshot(): Promise<string | null> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
      audio: false,
    });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video.play().then(resolve).catch(reject);
      };
      video.onerror = () => reject(new Error('Camera stream failed to load'));
    });

    await new Promise((r) => setTimeout(r, 350));

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', 0.82).split(',')[1] || null;
  } catch {
    return null;
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
  }
}

export async function getDeviceLocation(): Promise<Record<string, unknown>> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { error: 'Geolocation is not supported on this device.' };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy),
        }),
      (err) => resolve({ error: err.message || 'Location permission denied.' }),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

export async function getDeviceSensors(): Promise<Record<string, unknown>> {
  if (typeof window === 'undefined') {
    return { error: 'Sensors unavailable.' };
  }
  const MotionCtor = window.DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (MotionCtor && typeof MotionCtor.requestPermission === 'function') {
    try {
      const state = await MotionCtor.requestPermission();
      if (state !== 'granted') {
        return { error: 'Motion sensor permission was denied.' };
      }
    } catch {
      return { error: 'Motion sensors require an explicit user gesture on iOS.' };
    }
  }
  return new Promise((resolve) => {
    let settled = false;
    const handler = (e: DeviceMotionEvent) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('devicemotion', handler);
      resolve({
        acceleration: {
          x: e.acceleration?.x ?? 0,
          y: e.acceleration?.y ?? 0,
          z: e.acceleration?.z ?? 0,
        },
        rotationRate: {
          alpha: e.rotationRate?.alpha ?? 0,
          beta: e.rotationRate?.beta ?? 0,
          gamma: e.rotationRate?.gamma ?? 0,
        },
      });
    };

    window.addEventListener('devicemotion', handler);
    setTimeout(() => {
      if (!settled) {
        settled = true;
        window.removeEventListener('devicemotion', handler);
        resolve({ error: 'Motion sensors unavailable or permission required.' });
      }
    }, 900);
  });
}

export async function executeHardwareTool(name?: string): Promise<HardwareToolResult> {
  if (name === 'take_photo') {
    const base64 = await captureCameraSnapshot();
    if (!base64) {
      return { response: { error: 'Unable to access camera or capture photo.' } };
    }
    return {
      response: { status: 'Photo captured successfully.' },
      inlineImageBase64: base64,
    };
  }
  if (name === 'get_location') {
    return { response: await getDeviceLocation() };
  }
  if (name === 'get_sensor_data') {
    return { response: await getDeviceSensors() };
  }
  return { response: { error: `Unknown tool: ${name || 'unspecified'}` } };
}
