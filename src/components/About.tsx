import { KITAP_KURALLARI, VARSAYILAN_KURALLAR } from "../content/kaynaklar";

export function About() {
  return (
    <section className="about" id="hakkinda">
      <div className="about-hero">
        <p className="eyebrow">Hakkında</p>
        <h2>
          Peyk<span className="run">run</span>
        </h2>
        <p>
          Peykrun, Kemal Kukul'un yöntemiyle kişisel koşu programı kurar. Kemal Kukul ultra patika koşucusu, antrenör ve{" "}
          <em>Ultra Başarılar Ne İster?</em> ile <em>Ultra Yorgunlukları Sevmek</em> kitaplarının yazarıdır. Program, o
          kitaplardaki dayanıklılık, tempo ve güç etaplarını; yokuş, denge, beslenme ve irtifa notlarını tek bir forma indirir.
          Ortaya çıkan şey kopya bir elit antrenman değil, seviyene göre kurulmuş bir şablondur.
        </p>
      </div>

      <div className="split">
        <article>
          <h3>Kitaplardan gelen omurga</h3>
          <ul>
            {KITAP_KURALLARI.map((row) => (
              <li key={row.id}>{row.metin}</li>
            ))}
          </ul>
        </article>
        <article className="plain">
          <h3>Kitaplarda olmayan planlama ölçüleri</h3>
          <p>Aşağıdakiler Kemal Kukul'un kitaplarından alınmış kurallar değildir. Programın kurulabilmesi için kullanılan varsayılanlardır.</p>
          <ul>
            {VARSAYILAN_KURALLAR.map((row) => (
              <li key={row.id}>{row.metin}</li>
            ))}
          </ul>
        </article>
      </div>

      <p className="disclaimer">
        Bu program tıbbi tavsiye değildir. 50 yaş üzeri veya kronik rahatsızlığı olanlar başlamadan önce doktor onayı almalıdır.
        Ağrı ve sakatlıkta antrenmanı kes, dinlen ve bir uzmana danış.
      </p>
    </section>
  );
}
