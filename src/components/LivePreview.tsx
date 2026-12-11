import { formatPace, formatSure } from "../domain/paces";
import { buildPreview } from "../domain/preview";
import type { FormValues, GecmisYaris } from "../domain/types";

interface Props {
  form: FormValues;
  gecmis: GecmisYaris[];
}

export function LivePreview({ form, gecmis }: Props) {
  const preview = buildPreview(form, gecmis);
  return (
    <aside className="preview-card" aria-live="polite" data-testid="live-preview">
      <p className="eyebrow">Canlı önizleme</p>
      <h3>{preview.haftaNotu}</h3>
      <dl>
        <div>
          <dt>Tahmini seviye</dt>
          <dd>
            {preview.seviyeEtiket}
            {preview.walkRun ? " · yürü-koş" : ""}
          </dd>
        </div>
        <div>
          <dt>Mesafe</dt>
          <dd>{preview.mesafeKm ? `${preview.mesafeKm.toLocaleString("tr-TR")} km` : "—"}</dd>
        </div>
        <div>
          <dt>D+</dt>
          <dd>{preview.dPlus != null ? `${preview.dPlus.toLocaleString("tr-TR")} m` : "—"}</dd>
        </div>
        <div>
          <dt>Efor mesafesi</dt>
          <dd>{preview.efor != null ? `${preview.efor.toLocaleString("tr-TR")} km` : "—"}</dd>
        </div>
      </dl>
      {preview.enUzunYaris > 0 && <p className="fine">En uzun yarışın {preview.enUzunYaris} km olarak duruyor.</p>}
      {preview.referans && <p className="fine">Tempo çıpası: {preview.referans}</p>}
      {preview.tahmin ? (
        <p className="estimate-pill">
          Tahmini bitiş {formatSure(preview.tahmin.dakika)} · {formatPace(preview.tahmin.tempoDkPerKm)}/km · tahmindir
        </p>
      ) : (
        <p className="fine">Bitiş tahmini için bir süre gir veya geçmiş yarış ekle.</p>
      )}
    </aside>
  );
}
