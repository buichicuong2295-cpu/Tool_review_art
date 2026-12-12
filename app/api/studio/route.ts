import { all, artworkTrash } from '../../../lib/db';
import { InputError, fields } from '../../../lib/input';
import { operate, upload } from '../../../lib/operations';
import { visionStatus } from '../../../lib/vision';
import { reapArtworkFiles } from '../../../lib/trash';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export function GET() {
  reapArtworkFiles();
  return Response.json({
    assets:all('assets'),rules:all('rules'),reviews:all('reviews'),approvals:all('approvals'),trash:artworkTrash(),knowledge:all('knowledge'),...visionStatus(),
  },{headers:{'Cache-Control':'no-store'}});
}
export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== new URL(request.url).host) throw new InputError('Nguồn yêu cầu không hợp lệ.',403);
    if (request.headers.get('content-type')?.includes('multipart/form-data')) return Response.json(await upload(await request.formData()),{status:201});
    const body = fields(await request.json());
    return Response.json(await operate(String(body.action),body));
  } catch (error) {
    if (error instanceof InputError) return Response.json({error:error.message},{status:error.status});
    if (error instanceof SyntaxError) return Response.json({error:'Dữ liệu gửi lên không hợp lệ.'},{status:400});
    console.error(error);
    return Response.json({error:'Máy chủ chưa lưu được thay đổi. Hãy thử lại.'},{status:500});
  }
}
