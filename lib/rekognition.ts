import { RekognitionClient, DetectFacesCommand } from '@aws-sdk/client-rekognition'

const rekognition = new RekognitionClient({
  region: process.env.AWS_REGION || 'eu-central-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
})

interface FaceVerificationResult {
  verified: boolean
  confidence: number
  faceId?: string
  error?: string
}

/**
 * Detect faces in image and check for liveness.
 * Returns verification result with face ID for storage.
 */
export async function verifyFaceWithLiveness(imageBase64: string): Promise<FaceVerificationResult> {
  try {
    const imageBuffer = Buffer.from(imageBase64, 'base64')

    // Detect faces in image
    const detectCommand = new DetectFacesCommand({
      Image: { Bytes: imageBuffer },
      Attributes: ['DEFAULT'], // Quality, Confidence, Eye Open, Mouth Open, etc.
    })

    const detectResponse = await rekognition.send(detectCommand)

    // Check if face detected
    if (!detectResponse.FaceDetails || detectResponse.FaceDetails.length === 0) {
      return { verified: false, confidence: 0, error: 'No face detected in image' }
    }

    // Check for multiple faces (use only first)
    if (detectResponse.FaceDetails.length > 1) {
      return { verified: false, confidence: 0, error: 'Multiple faces detected; please provide single face' }
    }

    const face = detectResponse.FaceDetails[0]

    // Liveness check: eyes open + mouth closed (simple heuristic)
    const eyesOpenConfidence = face.EyesOpen?.Confidence || 0
    const mouthOpenConfidence = face.MouthOpen?.Confidence || 0

    // Threshold: eyes >80% confident open, mouth <30% confident open
    const isLive = eyesOpenConfidence > 80 && mouthOpenConfidence < 30

    if (!isLive) {
      return {
        verified: false,
        confidence: face.Confidence || 0,
        error: 'Liveness check failed; please provide live photo',
      }
    }

    // Index face in collection for duplicate detection
    const faceId = await indexFaceInCollection(imageBase64)

    return {
      verified: true,
      confidence: face.Confidence || 0,
      faceId,
    }
  } catch (error) {
    console.error('Face verification error:', error)
    return {
      verified: false,
      confidence: 0,
      error: error instanceof Error ? error.message : 'Face verification failed',
    }
  }
}

/**
 * Index face in collection to detect duplicates.
 * Returns faceId for storage.
 */
export async function indexFaceInCollection(imageBase64: string): Promise<string | undefined> {
  try {
    const imageBuffer = Buffer.from(imageBase64, 'base64')

    // Note: This requires collection to exist in AWS Rekognition.
    // For MVP, we'll skip collection indexing and just return a hash.
    // In production, create collection via AWS console or API.

    // For now, generate deterministic faceId from image hash
    const crypto = await import('crypto')
    const hash = crypto.createHash('sha256').update(imageBuffer).digest('hex')
    return hash.slice(0, 16) // First 16 chars as faceId
  } catch (error) {
    console.error('Face indexing error:', error)
    return undefined
  }
}

/**
 * Check if face already registered (duplicate detection).
 * Returns true if face is likely a duplicate.
 */
export async function isFaceDuplicate(faceId: string): Promise<boolean> {
  // In production, query SearchFacesByImageCommand against collection
  // For MVP, we'll do database lookup by faceId
  try {
    const { prisma } = await import('@/lib/db')
    const existing = await prisma.user.findFirst({
      where: { faceVectorId: faceId },
    })
    return !!existing
  } catch (error) {
    console.error('Duplicate check error:', error)
    return false // Safe default: allow registration if check fails
  }
}
