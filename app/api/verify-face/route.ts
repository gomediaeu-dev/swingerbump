import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json()

    if (!image) {
      return Response.json({ message: 'No image' }, { status: 400 })
    }

    // TODO: AWS Rekognition face verification
    // For now, simulate verification
    const isValid = true

    if (!isValid) {
      return Response.json({ message: 'Face verification failed' }, { status: 400 })
    }

    return Response.json({ verified: true }, { status: 200 })
  } catch (error) {
    return Response.json({ message: 'Error' }, { status: 500 })
  }
}
