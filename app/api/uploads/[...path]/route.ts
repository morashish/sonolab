import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import path from 'path'
import { logger } from '@/lib/logger'

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads', 'payments')

const MIME: Record<string, string> = {
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.webp': 'image/webp',
  '.gif':  'image/gif',
  '.pdf':  'application/pdf',
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    // Reconstruct filename and prevent path traversal
    const segments = params.path.map((s) => path.basename(s))
    const filename  = segments.join('_') // flatten to single file name
    const filePath  = path.join(UPLOAD_DIR, filename)

    // Ensure resolved path stays inside UPLOAD_DIR
    const resolved = path.resolve(filePath)
    if (!resolved.startsWith(path.resolve(UPLOAD_DIR))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const buffer   = await readFile(resolved)
    const ext      = path.extname(filename).toLowerCase()
    const mimeType = MIME[ext] ?? 'application/octet-stream'

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':        mimeType,
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control':       'private, max-age=3600',
      },
    })
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 })
    }
    logger.error('uploads route failed', err)
    return NextResponse.json({ error: 'Failed to serve file.' }, { status: 500 })
  }
}
