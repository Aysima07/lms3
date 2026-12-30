import { dosyayaYonlendir } from "@/lib/imzali-dosya";

export async function GET(
  _: Request,
  { params }: RouteContext<"/teslimler/[id]/dosya">,
) {
  return dosyayaYonlendir("teslimler", "teslimler", (await params).id);
}
