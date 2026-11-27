import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

export const noAndroid = Capacitor.getPlatform() === 'android'

export async function fotografar() {
  try {
    // A Activity da câmera usa as próprias permissões. A foto fica fora da galeria.
    const foto = await Camera.getPhoto({
      source: CameraSource.Camera,
      resultType: CameraResultType.Uri,
      quality: 75,
      width: 1024,
      height: 1024,
      correctOrientation: true,
      saveToGallery: false,
    })
    if (!foto.webPath) throw new Error('A câmera não retornou uma imagem.')
    const arquivo = await fetch(foto.webPath)
    if (!arquivo.ok) throw new Error('Não foi possível ler a foto.')
    return compactarFoto(await arquivo.blob())
  } catch (error) {
    if (error instanceof Error && /cancel|no image picked/i.test(error.message)) return null
    throw error
  }
}

export async function compactarFoto(arquivo: Blob): Promise<Blob> {
  const url = URL.createObjectURL(arquivo)
  try {
    const imagem = new Image()
    imagem.src = url
    await imagem.decode()
    const escala = Math.min(1, 1024 / Math.max(imagem.naturalWidth, imagem.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala))
    canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala))
    const contexto = canvas.getContext('2d')
    if (!contexto) throw new Error('Não foi possível processar a imagem.')
    contexto.fillStyle = '#ffffff'
    contexto.fillRect(0, 0, canvas.width, canvas.height)
    contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Não foi possível compactar a imagem.')),
      'image/jpeg',
      0.78,
    ))
  } finally {
    URL.revokeObjectURL(url)
  }
}
