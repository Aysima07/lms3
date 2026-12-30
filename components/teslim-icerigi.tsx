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
    <>
      <p className="break-words whitespace-pre-wrap">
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
          className="baglanti"
        >
          Dosyayı aç
        </a>
      )}
    </>
  );
}
