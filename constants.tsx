
import { Preset } from './types';

export const FASHION_PRESETS: Preset[] = [
  {
    id: 'al-naseem-luxury',
    name: 'Al Naseem Elite',
    nameAr: 'حملة النسيم الفاخرة',
    icon: '⚜️',
    prompt: `Transform this image into a high-end luxury fashion campaign suitable for professional printing.
Reveal and enhance the model’s face naturally while preserving her real facial features, expression, and identity with no distortion.
Preserve the exact body proportions, pose, and dress design without any modification.
Replace the background with an ultra-luxurious, elegant setting inspired by international fashion brands like Chanel or Dior.
Use refined architectural elements, warm neutral tones, subtle textures, and cinematic soft lighting to create a premium atmosphere.
Add the luxury brand logo "AL NASEEM" in an elegant, refined serif font. Place the logo in the top-left corner with a prestigious, perfectly balanced layout.
Add the Arabic name "النسيم" subtly underneath the English logo in a smaller minimalist font.
Apply professional editorial retouching:
- Natural high-end skin retouch (no plastic effect)
- Enhanced fabric shine and texture
- Balanced contrast and luxury color grading
- Refined highlights on face and dress
Add subtle premium branding elements: delicate watermark pattern with brand initials (AN), minimal gold or champagne accents.
International luxury fashion campaign aesthetic.
Output & Print Requirements:
- Aspect ratio optimized for professional printing (23.5 x 29.5 cm).
- Ultra-high resolution, sharp details, no noise, no artifacts.
- Clean margins for print safety.
Negative Prompt: No face change, no body modification, no blur, no over-smoothing, no plastic skin, no AI artifacts, no distortion, no exaggerated curves, no extra limbs, no change in branding or text.`
  },
  {
    id: 'nano-4k-upscale',
    name: 'Nano 4K Professional',
    nameAr: 'ترقية 4K الاحترافية',
    icon: '💎',
    prompt: `Ultra high-resolution 4K upscale, professional luxury fashion photography.
Preserve the model’s exact facial features, identity, skin texture, body proportions, and pose with zero distortion.
Enhance sharpness, fine details, fabric texture, lace edges, and clarity.
Natural skin tones, realistic lighting, soft shadows, cinematic depth.
Maintain the original background but refine it for premium clarity and depth.
No face alteration, no body reshaping, no artificial beauty filters.
Print-ready, editorial quality, clean and realistic.
Negative Prompt: No face change, no body modification, no blur, no over-smoothing, no plastic skin, no AI artifacts, no distortion.`
  },
  {
    id: 'vogue-editorial',
    name: 'Vogue Editorial',
    nameAr: 'تحرير فوغ العالمي',
    icon: '📸',
    prompt: `Professional editorial retouching. Keep the person and background exactly as they are.
Apply high-end skin retouch (preserving texture), enhance fabric highlights, and perform luxury color grading.
Ensure the image looks like it came from a professional fashion magazine shoot (Vogue style).
High contrast, refined shadows, and cinematic atmosphere with subtle grain for authentic film feel.`
  },
  {
    id: 'minimalist-studio',
    name: 'Minimalist Studio',
    nameAr: 'استوديو نانو الحديث',
    icon: '🏛️',
    prompt: `Keep the subject exactly as they are.
Replace the background with a minimalist, high-end architectural studio setting.
Warm beige and cream tones, soft cinematic lighting, clean surfaces, and an atmosphere of quiet luxury.
Natural highlights on the subject that match the new studio environment.`
  }
];
