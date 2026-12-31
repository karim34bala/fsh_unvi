import { Printer, X } from 'lucide-react';
import { getDepartmentName, getMention } from '../lib/memoireData';

export default function PvPrintModal({ proposal, departments, onClose }) {
  if (!proposal) return null;
  const disc = proposal.discussion || {};
  const depName = getDepartmentName(proposal.department_code, departments);
  const isApproved = disc.decision === 'true' || proposal.defense_authorized === 'true';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop pv-modal-backdrop" onClick={onClose}>
      <div className="pv-modal card" onClick={(e) => e.stopPropagation()}>
        <div className="pv-modal-toolbar no-print">
          <h3>معاينة محضر مناقشة مذكرة الماستر</h3>
          <div className="pv-toolbar-actions">
            <button type="button" className="btn primary" onClick={handlePrint}>
              <Printer size={16} />
              <span>طباعة / حفظ PDF</span>
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="pv-document" dir="rtl">
          <div className="pv-header-center">
            <h3>وزارة التعليم العالي والبحث العلمي</h3>
            <h4 dir="ltr">MINISTRY OF HIGHER EDUCATION AND SCIENTIFIC RESEARCH</h4>
            <h4>جامعة الجزائر 2 أبو القاسم سعد الله</h4>
            <h4 dir="ltr">University of Algiers 2 Abu Al–Qasim Saadallah</h4>
          </div>

          <div className="pv-sub-header">
            <div>
              <p>كلية العلوم الإنسانية</p>
              <p>رقم المحضر: ....................</p>
            </div>
            <div className="pv-left" dir="ltr">
              <p>Faculty of Humanities Sciences</p>
              <p dir="rtl">السنة الجامعية: {disc.academic_year || '2025 / 2026'}</p>
            </div>
          </div>

          <hr className="pv-rule" />

          <h2 className="pv-title">محضر مناقشة مذكرة الماستر</h2>

          <p className="pv-decree">
            بمقتضى القرار الوزاري رقم 1165 المؤرخ في 04 أكتوبر 2025 الذي يحدد كيفيات التسجيل وإعادة
            التسجيل في التكوينات لنيل شهادتي الليسانس والماستر، وكذا كيفيات التنظيم والتقييم والتدرج فيهما.
          </p>

          <p className="pv-student-line">
            1. الطالب(ة): <strong>{proposal.student_name || '....................'}</strong>
            <span className="pv-gap">رقم التسجيل: <strong dir="ltr">{proposal.student_matricule || '—'}</strong></span>
          </p>

          {proposal.binome_name && (
            <p className="pv-student-line">
              2. الطالب(ة): <strong>{proposal.binome_name}</strong>
              <span className="pv-gap">رقم التسجيل: <strong dir="ltr">{proposal.binome_matricule || '—'}</strong></span>
            </p>
          )}

          <p className="pv-memoire-line">
            ناقش(ا) مذكرة الماستر بعنوان: <strong>{proposal.title_ar}</strong>
          </p>
          <p className="pv-memoire-line">
            وذلك للحصول على شهادة الماستر في <strong>{depName}</strong>
            <span className="pv-gap">تخصص: <strong>{proposal.specialty || '....................'}</strong></span>
          </p>

          <p className="pv-memoire-line">
            عينت لجنة المناقشة بقرار من فريق التكوين وتتكون اللجنة من الأساتذة:
          </p>

          <table className="pv-table">
            <thead>
              <tr>
                <th>الاسم واللقب</th>
                <th>الصفة</th>
                <th>الدرجة العلمية</th>
                <th>التوقيع</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{disc.jury2_name || '....................'}</td>
                <td>رئيساً</td>
                <td>{disc.jury2_grade || '....................'}</td>
                <td className="pv-sig-cell" />
              </tr>
              <tr>
                <td>{disc.jury1_name || proposal.supervisor_name || '....................'}</td>
                <td>مقرراً</td>
                <td>{disc.jury1_grade || '....................'}</td>
                <td className="pv-sig-cell" />
              </tr>
              <tr>
                <td>{disc.jury3_name || '....................'}</td>
                <td>عضواً</td>
                <td>{disc.jury3_grade || '....................'}</td>
                <td className="pv-sig-cell" />
              </tr>
            </tbody>
          </table>

          {isApproved ? (
            <p className="pv-result-line">
              لقد تحصل الطالب(ة) أو الطالبان أعلاه على النقاط التالية:
              <span className="pv-gap">تقييم المذكرة: <strong>{disc.avg_memoire != null ? disc.avg_memoire : '.....'} / 08</strong></span>
              <span className="pv-gap">تقييم المناقشة: <strong>{disc.score_discussion != null ? disc.score_discussion : '.....'} / 12</strong></span>
              <span className="pv-gap">النقطة النهائية: <strong>{disc.final_score != null ? disc.final_score : '.....'} / 20</strong></span>
              <span className="pv-gap">بتقدير: <strong>{getMention(disc.final_score)}</strong></span>
            </p>
          ) : (
            <p className="pv-result-line">
              رفض بحث الطالب(ة) أو الطالبان المذكوران أعلاه بسبب: ........................................................................
            </p>
          )}

          <div className="pv-signatures">
            <div>
              <strong>مسؤول فريق شعبة التكوين</strong>
            </div>
            <div>
              <strong>رئيس القسم</strong>
            </div>
            <div>
              <strong>في الجزائر في: .... / .... / ........</strong>
            </div>
          </div>

          <p className="pv-footer-scale">
            التقديرات: من 10 إلى 12: مقبول • من 12 إلى 14: قريب من الجيد • من 14 إلى 16: جيد • من 16 إلى 18: جيد جداً • من 18 إلى 20: ممتاز.
          </p>
        </div>
      </div>
    </div>
  );
}
