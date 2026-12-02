export type ImageStudioBackground = "ivory" | "stone" | "champagne" | "walnut";

export type ImageStudioSettings = {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  frameScale: number;
  vignette: number;
  shadow: number;
  background: ImageStudioBackground;
};

export type ImageStudioPreset = {
  id: string;
  label: string;
  description: string;
  settings: ImageStudioSettings;
};

export const IMAGE_STUDIO_BACKGROUNDS: Record<ImageStudioBackground, string> = {
  ivory: "#faf8f5",
  stone: "#f0ebe3",
  champagne: "#c9b99a",
  walnut: "#8b7355"
};

export const DEFAULT_IMAGE_STUDIO_SETTINGS: ImageStudioSettings = {
  brightness: 103,
  contrast: 102,
  saturation: 96,
  warmth: 3,
  frameScale: 88,
  vignette: 4,
  shadow: 14,
  background: "ivory"
};

export const IMAGE_STUDIO_PRESETS: ImageStudioPreset[] = [
  {
    id: "clean-ivory",
    label: "Clean ivory",
    description: "Bright, restrained and catalogue-ready.",
    settings: {
      brightness: 107,
      contrast: 101,
      saturation: 92,
      warmth: 2,
      frameScale: 84,
      vignette: 0,
      shadow: 10,
      background: "ivory"
    }
  },
  {
    id: "warm-luxury",
    label: "Warm luxury",
    description: "Soft champagne warmth with editorial depth.",
    settings: {
      brightness: 104,
      contrast: 106,
      saturation: 97,
      warmth: 8,
      frameScale: 88,
      vignette: 7,
      shadow: 18,
      background: "stone"
    }
  },
  {
    id: "natural-marble",
    label: "Natural marble",
    description: "Faithful colour with gentle clarity.",
    settings: {
      brightness: 102,
      contrast: 104,
      saturation: 100,
      warmth: 1,
      frameScale: 90,
      vignette: 2,
      shadow: 12,
      background: "ivory"
    }
  },
  {
    id: "gallery-depth",
    label: "Gallery depth",
    description: "A richer, more dramatic presentation.",
    settings: {
      brightness: 97,
      contrast: 112,
      saturation: 94,
      warmth: 5,
      frameScale: 91,
      vignette: 16,
      shadow: 24,
      background: "champagne"
    }
  }
];

function containsAny(value: string, terms: string[]) {
  return terms.some((term) => value.includes(term));
}

export function interpretImageDescription(description: string) {
  const value = description.trim().toLowerCase();
  const finishValue = value.replace(/soft\s+shadow/g, "shadow");
  const settings = { ...DEFAULT_IMAGE_STUDIO_SETTINGS };
  const notes: string[] = [];

  if (containsAny(value, ["bright", "airy", "light", "fresh"])) {
    settings.brightness = 108;
    settings.contrast = 101;
    notes.push("brighter exposure");
  }
  if (containsAny(value, ["warm", "golden", "champagne", "cosy", "cozy"])) {
    settings.warmth = 9;
    settings.background = "champagne";
    notes.push("warm champagne tone");
  }
  if (containsAny(value, ["clean", "minimal", "catalogue", "catalog", "white", "ivory"])) {
    settings.brightness = Math.max(settings.brightness, 106);
    settings.saturation = 92;
    settings.vignette = 0;
    settings.background = "ivory";
    notes.push("clean ivory presentation");
  }
  if (containsAny(value, ["natural", "authentic", "true colour", "true color"])) {
    settings.saturation = 100;
    settings.warmth = 1;
    settings.contrast = 104;
    notes.push("natural marble colour");
  }
  if (containsAny(value, ["dramatic", "moody", "gallery", "rich", "bold"])) {
    settings.brightness = 97;
    settings.contrast = 112;
    settings.vignette = 16;
    settings.shadow = 24;
    notes.push("gallery-style depth");
  }
  if (containsAny(finishValue, ["soft", "gentle", "subtle"])) {
    settings.contrast = Math.min(settings.contrast, 102);
    settings.vignette = Math.min(settings.vignette, 4);
    settings.shadow = 10;
    notes.push("soft finish");
  }
  if (containsAny(value, ["full product", "more space", "spacious", "zoom out", "not cropped"])) {
    settings.frameScale = 78;
    notes.push("more space around the product");
  }
  if (containsAny(value, ["close", "close-up", "zoom in", "larger product"])) {
    settings.frameScale = 98;
    notes.push("closer framing");
  }
  if (containsAny(value, ["stone", "neutral", "marble tone"])) {
    settings.background = "stone";
    notes.push("soft stone surround");
  }
  if (containsAny(value, ["walnut", "brown", "dark surround"])) {
    settings.background = "walnut";
    settings.shadow = Math.max(settings.shadow, 18);
    notes.push("walnut surround");
  }
  if (containsAny(value, ["no shadow", "flat"])) {
    settings.shadow = 0;
    notes.push("no frame shadow");
  } else if (containsAny(value, ["shadow", "floating"])) {
    settings.shadow = 22;
    notes.push("soft frame shadow");
  }

  return {
    settings,
    notes: notes.length > 0
      ? notes
      : ["balanced natural enhancement"]
  };
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  context.lineTo(x + safeRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  context.lineTo(x, y + safeRadius);
  context.quadraticCurveTo(x, y, x + safeRadius, y);
  context.closePath();
}

export function drawSmartImage(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement,
  settings: ImageStudioSettings
) {
  const outputSize = 1200;
  canvas.width = outputSize;
  canvas.height = outputSize;

  const context = canvas.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, outputSize, outputSize);
  context.fillStyle = IMAGE_STUDIO_BACKGROUNDS[settings.background];
  context.fillRect(0, 0, outputSize, outputSize);

  const available = outputSize * 0.82;
  const containScale = Math.min(available / source.naturalWidth, available / source.naturalHeight);
  const displayScale = containScale * (settings.frameScale / 88);
  const width = source.naturalWidth * displayScale;
  const height = source.naturalHeight * displayScale;
  const x = (outputSize - width) / 2;
  const y = (outputSize - height) / 2;
  const radius = Math.max(10, Math.min(width, height) * 0.018);

  context.save();
  drawRoundedRect(context, x, y, width, height, radius);
  context.clip();
  context.shadowColor = `rgba(55, 44, 34, ${Math.min(0.32, settings.shadow / 80)})`;
  context.shadowBlur = settings.shadow * 1.6;
  context.shadowOffsetY = settings.shadow * 0.7;
  const sepia = Math.max(0, settings.warmth) * 0.55;
  const hue = settings.warmth < 0 ? settings.warmth * 0.65 : settings.warmth * -0.12;
  context.filter = [
    `brightness(${settings.brightness}%)`,
    `contrast(${settings.contrast}%)`,
    `saturate(${settings.saturation}%)`,
    `sepia(${sepia}%)`,
    `hue-rotate(${hue}deg)`
  ].join(" ");
  context.drawImage(source, x, y, width, height);
  context.filter = "none";

  if (settings.vignette > 0) {
    const gradient = context.createRadialGradient(
      outputSize / 2,
      outputSize / 2,
      Math.min(width, height) * 0.18,
      outputSize / 2,
      outputSize / 2,
      Math.max(width, height) * 0.68
    );
    gradient.addColorStop(0, "rgba(45, 34, 25, 0)");
    gradient.addColorStop(1, `rgba(45, 34, 25, ${settings.vignette / 100})`);
    context.fillStyle = gradient;
    context.fillRect(x, y, width, height);
  }
  context.restore();

  context.save();
  drawRoundedRect(context, x, y, width, height, radius);
  context.strokeStyle = "rgba(139, 115, 85, 0.18)";
  context.lineWidth = 2;
  context.stroke();
  context.restore();
}

export function canvasToJpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The enhanced image could not be prepared."));
    }, "image/jpeg", 0.9);
  });
}
