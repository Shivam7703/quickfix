import { NextResponse } from 'next/server';
import { writeFile, rename, unlink } from 'fs/promises';
import crypto from 'crypto';
import { isAdmin } from '@/lib/auth';

const MAX_CATALOGUE = 40 * 1024 * 1024; // 40 MB

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const target = process.env.CATALOGUE_PATH;
  if (!target) {
    return NextResponse.json({ error: 'CATALOGUE_PATH is not set in .env' }, { status: 500 });
  }

  let tmp = '';
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Choose a PDF file' }, { status: 400 });
    }
    if (file.size > MAX_CATALOGUE) {
      return NextResponse.json({ error: 'Catalogue is larger than 40 MB' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    // Asli PDF file hamesha %PDF- se shuru hoti hai, sirf extension se pehchaan nahi karte
    if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') {
      return NextResponse.json({ error: 'This is not a valid PDF file' }, { status: 400 });
    }

  
    tmp = `${target}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await writeFile(tmp, buf);
    await rename(tmp, target);

    return NextResponse.json({ ok: true, size: buf.length });
  } catch (e) {
    if (tmp) await unlink(tmp).catch(() => {});
    console.error(e);
    return NextResponse.json({ error: 'Could not save the catalogue' }, { status: 500 });
  }
}