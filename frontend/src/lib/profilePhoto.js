export async function prepareProfilePhoto(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Elige una imagen de tu galería.');
  if (file.size > 12 * 1024 * 1024) throw new Error('La foto debe pesar menos de 12 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 320;
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, 320, 320);
    context.drawImage(image, (image.naturalWidth-side)/2, (image.naturalHeight-side)/2, side, side, 0, 0, 320, 320);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally { URL.revokeObjectURL(url); }
}
