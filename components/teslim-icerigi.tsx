import { dosyaAdi } from "@/lib/dosya-adi";

/** Teslim metni (yalnızca bağlantıysa tıklanabilir) ve varsa dosyası. */
export function TeslimIcerigi({
  id,
  icerik,
  dosyaYolu,
}: {
  id: number;
  icerik: string;
  dosyaYolu: string | null;
}) {
  const baglanti = /^https?:\/\/\S+$/i.test(icerik);
  return (
    <div className="max-w-prose space-y-1.5">
      <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">
        {baglanti ? (
          <a
            href={icerik}
            target="_blank"
            rel="noopener noreferrer"
            className="baglanti"
          >
            {icerik}
          </a>
        ) : (
          icerik
        )}
      </p>
      {dosyaYolu && (
        <a
          href={`/teslimler/${id}/dosya`}
          target="_blank"
          rel="noopener"
          title={dosyaAdi(dosyaYolu)}
          className="baglanti"
        >
          Dosyayı aç
        </a>
      )}
    </div>
  );
}
