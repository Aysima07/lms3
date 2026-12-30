import { dosyayaYonlendir } from "@/lib/imzali-dosya";

export async function GET(
  _: Request,
  { params }: RouteContext<"/materyaller/[id]/dosya">,
) {
  return dosyayaYonlendir("ders_materyalleri", "materyaller", (await params).id);
}
