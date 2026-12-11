import { useState } from "react";
import { applyCourseToForm, parseCourseXml, type CourseStats } from "../domain/gpx";
import type { FormValues } from "../domain/types";
import { ElevationProfile } from "./ElevationProfile";

interface Props {
  form: FormValues;
  parkur: CourseStats | null;
  onParkur: (course: CourseStats | null) => void;
  onApply: (form: FormValues) => void;
}

export function CourseUpload({ form, parkur, onParkur, onApply }: Props) {
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    setError("");
    if (!file) return;
    if (file.size > 8_000_000) {
      setError("Dosya 8 MB sınırını aşıyor. Parkuru sadeleştirip tekrar dene.");
      return;
    }
    const text = await file.text();
    const parsed = parseCourseXml(text, file.name);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onParkur(parsed.value);
    onApply(applyCourseToForm(form, parsed.value));
  }

  return (
    <div className="course-box" data-testid="course-upload">
      <div className="course-head">
        <h3>Parkur dosyası</h3>
        <p>GPX veya KML dosyası bu cihazda okunur. Mesafe, tırmanış (D+) ve iniş (D−) çıkar, profil çizilir.</p>
      </div>
      <label className="file-btn">
        Dosya seç
        <input
          type="file"
          accept=".gpx,.kml,application/gpx+xml,application/vnd.google-earth.kml+xml"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void onFile(file);
            event.target.value = "";
          }}
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      {parkur && (
        <div className="course-result" data-testid="gpx-result">
          <dl>
            <div>
              <dt>Dosya</dt>
              <dd>{parkur.dosyaAdi}</dd>
            </div>
            <div>
              <dt>Mesafe</dt>
              <dd>{parkur.mesafeKm.toLocaleString("tr-TR")} km</dd>
            </div>
            <div>
              <dt>D+</dt>
              <dd>{parkur.dPlusM.toLocaleString("tr-TR")} m</dd>
            </div>
            <div>
              <dt>D−</dt>
              <dd>{parkur.dMinusM.toLocaleString("tr-TR")} m</dd>
            </div>
          </dl>
          <ElevationProfile points={parkur.profil} label={`${parkur.dosyaAdi} yükseklik profili`} />
          <p className="fine">2 metreden küçük GPS salınımı tırmanışa yazılmaz. Mesafe ve D+ forma geçti; istersen aşağıdan değiştir.</p>
          <button type="button" className="ghost" onClick={() => onParkur(null)}>
            Dosyayı kaldır
          </button>
        </div>
      )}
    </div>
  );
}
