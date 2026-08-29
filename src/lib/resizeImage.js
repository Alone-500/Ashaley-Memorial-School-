/**
 * Resizes/crops an image file to an exact pixel size before upload, using a
 * "cover" fit (fills the box completely, cropping overflow) so every
 * signature/stamp ends up a consistent, small, predictable size — instead of
 * whatever resolution someone's phone camera happens to produce.
 *
 * Returns a Blob ready to upload.
 */
export function resizeImageToBlob(file, targetWidth, targetHeight) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => { img.src = e.target.result }
    reader.onerror = reject

    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext('2d')

      // Cover-fit math: scale so the image fills the box, then center-crop
      const scale = Math.max(targetWidth / img.width, targetHeight / img.height)
      const scaledW = img.width * scale
      const scaledH = img.height * scale
      const offsetX = (targetWidth - scaledW) / 2
      const offsetY = (targetHeight - scaledH) / 2

      ctx.fillStyle = '#FFFFFF' // white backing, in case of transparent PNGs
      ctx.fillRect(0, 0, targetWidth, targetHeight)
      ctx.drawImage(img, offsetX, offsetY, scaledW, scaledH)

      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Image processing failed'))
      }, 'image/png', 0.9)
    }
    img.onerror = () => reject(new Error('Could not read image file'))

    reader.readAsDataURL(file)
  })
}

/**
 * Scales an image DOWN to fit within maxWidth × maxHeight, preserving aspect
 * ratio — no cropping. Use this for general content photos (gallery, news
 * covers, hero images) where cutting off part of the photo would be wrong,
 * unlike signatures/stamps where a fixed box makes sense. If the image is
 * already smaller than the max, it's left alone (never upscaled).
 * Outputs JPEG at 0.82 quality — a large size/quality win for photos, which
 * don't need PNG's lossless precision the way a signature line does.
 */
export function scaleDownToBlob(file, maxWidth, maxHeight) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => { img.src = e.target.result }
    reader.onerror = reject

    img.onload = () => {
      const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1) // never upscale
      const outW = Math.round(img.width * scale)
      const outH = Math.round(img.height * scale)

      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, outW, outH)

      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Image processing failed'))
      }, 'image/jpeg', 0.82)
    }
    img.onerror = () => reject(new Error('Could not read image file'))

    reader.readAsDataURL(file)
  })
}
