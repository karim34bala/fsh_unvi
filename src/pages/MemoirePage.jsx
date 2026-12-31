import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen,
  FileText,
  Upload,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Calendar,
  MapPin,
  Printer,
  Edit3,
  Plus,
  Search,
  Award,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  DEMO_DEPARTMENTS,
  DEMO_SPECIALTIES,
  DEMO_ROOMS,
  DEMO_PROFS,
  DEMO_PROPOSALS,
  PROPOSAL_STATUS_LABELS,
  getDepartmentName,
  getMention,
} from '../lib/memoireData';
import PvPrintModal from '../components/PvPrintModal';

function formatDateTime(value) {
  if (!value) return 'لم يُحدّد بعد';
  try {
    return new Date(value).toLocaleString('ar-DZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}

function toDatetimeLocal(value) {
  if (!value) return '';
  try {
    const d = new Date(value);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

export default function MemoirePage() {
  const { profile, demoMode } = useAuth();
  const role = profile?.role || 'student';

  const [departments, setDepartments] = useState(DEMO_DEPARTMENTS);
  const [specialties, setSpecialties] = useState(DEMO_SPECIALTIES);
  const [rooms, setRooms] = useState(DEMO_ROOMS);
  const [profs, setProfs] = useState(DEMO_PROFS);
  const [proposals, setProposals] = useState(DEMO_PROPOSALS);
  const [loading, setLoading] = useState(!demoMode);
  const [notice, setNotice] = useState({ type: '', text: '' });

  // Student form state
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [supervisorId, setSupervisorId] = useState('');
  const [hasBinome, setHasBinome] = useState(false);
  const [binomeMatricule, setBinomeMatricule] = useState('');
  const [binomeName, setBinomeName] = useState('');
  const [departmentCode, setDepartmentCode] = useState(profile?.department_code || 'HIS');
  const [specialty, setSpecialty] = useState(profile?.specialty || DEMO_SPECIALTIES[0].name_ar);
  const [editingStudent, setEditingStudent] = useState(false);

  // Prof view state
  const [profTab, setProfTab] = useState('supervision');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalScore, setEvalScore] = useState('');

  // Admin view state
  const [filterDep, setFilterDep] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [manageTarget, setManageTarget] = useState(null);
  const [manageForm, setManageForm] = useState({
    title_ar: '',
    binome_matricule: '',
    binome_name: '',
    jury1_id: '',
    jury2_id: '',
    jury3_id: '',
    room_name: '',
    defense_date: '',
    score_discussion: '',
    decision: 'pending',
    admin_valid: false,
  });
  const [newRoomName, setNewRoomName] = useState('');
  const [pvTarget, setPvTarget] = useState(null);

  const flash = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice({ type: '', text: '' }), 4500);
  };

  const loadData = useCallback(async () => {
    if (demoMode || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [depRes, splRes, roomRes, profRes, propRes, discRes] = await Promise.all([
        supabase.from('departments').select('*').order('id'),
        supabase.from('specialties').select('*').order('id'),
        supabase.from('defense_rooms').select('*').order('id'),
        supabase.from('profiles').select('id, full_name, department_code, grade, role').in('role', ['staff', 'admin']),
        supabase.from('thesis_proposals').select('*').order('created_at', { ascending: false }),
        supabase.from('thesis_discussions').select('*'),
      ]);

      if (depRes.data?.length) setDepartments(depRes.data);
      if (splRes.data?.length) setSpecialties(splRes.data);
      if (roomRes.data?.length) setRooms(roomRes.data);
      if (profRes.data?.length) setProfs(profRes.data);

      const discByProp = new Map((discRes.data || []).map((d) => [d.proposal_id, d]));
      const merged = (propRes.data || []).map((p) => ({
        ...p,
        discussion: discByProp.get(p.id) || null,
      }));
      setProposals(merged);
    } catch (err) {
      flash('error', err.message || 'تعذر تحميل بيانات مناقشات الماستر.');
    } finally {
      setLoading(false);
    }
  }, [demoMode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Derived student proposal
  const myProposal = useMemo(() => {
    if (!profile) return null;
    return (
      proposals.find(
        (p) =>
          p.student_id === profile.id ||
          (profile.matricule &&
            (p.student_matricule === profile.matricule || p.binome_matricule === profile.matricule))
      ) || null
    );
  }, [proposals, profile]);

  useEffect(() => {
    if (myProposal && editingStudent) {
      setTitleAr(myProposal.title_ar || '');
      setTitleEn(myProposal.title_en || '');
      setSupervisorId(myProposal.supervisor_id || '');
      setDepartmentCode(myProposal.department_code || 'HIS');
      setSpecialty(myProposal.specialty || '');
      setHasBinome(Boolean(myProposal.binome_name || myProposal.binome_matricule));
      setBinomeMatricule(myProposal.binome_matricule || '');
      setBinomeName(myProposal.binome_name || '');
    }
  }, [myProposal, editingStudent]);

  // Student submit/update proposal
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!titleAr.trim() || !supervisorId) {
      flash('error', 'يرجى إدخال عنوان المذكرة بالعربية واختيار الأستاذ المشرف.');
      return;
    }

    const prof = profs.find((p) => p.id === supervisorId);
    const payload = {
      student_id: profile.id,
      student_matricule: profile.matricule || null,
      student_name: profile.full_name || 'طالب',
      title_ar: titleAr.trim(),
      title_en: titleEn.trim(),
      supervisor_id: supervisorId,
      supervisor_name: prof?.full_name || '',
      department_code: departmentCode,
      specialty,
      binome_matricule: hasBinome ? binomeMatricule.trim() || null : null,
      binome_name: hasBinome ? binomeName.trim() || null : null,
      status: 'pending',
      response_note: 'قيد المعالجة',
    };

    if (demoMode || !supabase) {
      if (myProposal) {
        setProposals((prev) =>
          prev.map((p) => (p.id === myProposal.id ? { ...p, ...payload } : p))
        );
        flash('success', 'تم تحديث مقترح المذكرة (الوضع التجريبي).');
      } else {
        setProposals((prev) => [
          {
            id: `prop-${Date.now()}`,
            ...payload,
            pdf_url: null,
            pdf_name: null,
            share_enabled: false,
            correction_done: false,
            defense_authorized: 'pending',
            admin_valid: false,
            discussion: null,
          },
          ...prev,
        ]);
        flash('success', 'تم إيداع مقترح المذكرة بنجاح (الوضع التجريبي).');
      }
      setEditingStudent(false);
      return;
    }

    if (myProposal) {
      const { error } = await supabase.from('thesis_proposals').update(payload).eq('id', myProposal.id);
      if (error) return flash('error', error.message);
      flash('success', 'تم تحديث مقترح المذكرة بنجاح وإعادته لقيد المعالجة.');
    } else {
      const { error } = await supabase.from('thesis_proposals').insert(payload);
      if (error) return flash('error', error.message);
      flash('success', 'تم إيداع مقترح المذكرة بنجاح!');
    }
    setEditingStudent(false);
    await loadData();
  };

  // Student PDF upload
  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !myProposal) return;
    if (file.type !== 'application/pdf') {
      flash('error', 'مسموح فقط برفع ملفات بصيغة PDF.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      flash('error', 'حجم الملف يتجاوز الحد المسموح به (25 ميغابايت).');
      return;
    }

    if (demoMode || !supabase) {
      setProposals((prev) =>
        prev.map((p) => (p.id === myProposal.id ? { ...p, pdf_name: file.name, pdf_url: null } : p))
      );
      flash('success', `تم إرفاق الملف "${file.name}" بنجاح (الوضع التجريبي).`);
      return;
    }

    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const filePath = `${profile.id}/${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from('theses')
      .upload(filePath, file, { contentType: 'application/pdf', upsert: true });

    if (uploadError) return flash('error', uploadError.message);

    const { data: urlData } = supabase.storage.from('theses').getPublicUrl(filePath);
    const { error: updateError } = await supabase
      .from('thesis_proposals')
      .update({
        pdf_url: urlData.publicUrl,
        pdf_path: filePath,
        pdf_name: file.name,
      })
      .eq('id', myProposal.id);

    if (updateError) return flash('error', updateError.message);
    flash('success', 'تم رفع ملف المذكرة بنجاح.');
    await loadData();
  };

  const handleDeletePdf = async () => {
    if (!myProposal) return;
    if (demoMode || !supabase) {
      setProposals((prev) =>
        prev.map((p) => (p.id === myProposal.id ? { ...p, pdf_name: null, pdf_url: null } : p))
      );
      flash('success', 'تم حذف الملف.');
      return;
    }

    if (myProposal.pdf_path) {
      await supabase.storage.from('theses').remove([myProposal.pdf_path]);
    }
    const { error } = await supabase
      .from('thesis_proposals')
      .update({ pdf_url: null, pdf_path: null, pdf_name: null })
      .eq('id', myProposal.id);

    if (error) return flash('error', error.message);
    flash('success', 'تم حذف ملف المذكرة.');
    await loadData();
  };

  // Prof actions
  const updateProposalField = async (proposalId, patch, successMsg) => {
    if (demoMode || !supabase) {
      setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, ...patch } : p)));
      if (successMsg) flash('success', successMsg);
      return;
    }
    const { error } = await supabase.from('thesis_proposals').update(patch).eq('id', proposalId);
    if (error) return flash('error', error.message);
    if (successMsg) flash('success', successMsg);
    await loadData();
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    await updateProposalField(
      rejectTarget.id,
      { status: 'rejected', response_note: rejectReason.trim() || 'مرفوض من طرف المشرف' },
      'تم رفض المقترح مع إرسال التبرير.'
    );
    setRejectTarget(null);
    setRejectReason('');
  };

  const handleSaveEvaluation = async (e) => {
    e.preventDefault();
    if (!evalTarget) return;
    const score = Number(evalScore);
    if (Number.isNaN(score) || score < 0 || score > 8) {
      flash('error', 'تقييم المذكرة يجب أن يكون بين 0 و 8.');
      return;
    }

    const disc = evalTarget.discussion;
    const isJury2 = disc?.jury2_id === profile.id;
    const field = isJury2 ? 'score_j2' : 'score_j3';
    const nextJ2 = isJury2 ? score : disc?.score_j2;
    const nextJ3 = !isJury2 ? score : disc?.score_j3;
    const nextAvg =
      nextJ2 != null && nextJ3 != null ? Number(((Number(nextJ2) + Number(nextJ3)) / 2).toFixed(2)) : disc?.avg_memoire ?? null;

    if (demoMode || !supabase) {
      setProposals((prev) =>
        prev.map((p) =>
          p.id === evalTarget.id
            ? {
                ...p,
                discussion: {
                  ...p.discussion,
                  [field]: score,
                  avg_memoire: nextAvg,
                  final_score:
                    nextAvg != null && p.discussion?.score_discussion != null
                      ? Number((nextAvg + Number(p.discussion.score_discussion)).toFixed(2))
                      : p.discussion?.final_score,
                },
              }
            : p
        )
      );
      flash('success', 'تم حفظ تقييم المذكرة بنجاح.');
      setEvalTarget(null);
      setEvalScore('');
      return;
    }

    const { error } = await supabase
      .from('thesis_discussions')
      .update({ [field]: score })
      .eq('id', disc.id);

    if (error) return flash('error', error.message);
    flash('success', 'تم حفظ تقييم المذكرة وحساب المعدل تلقائياً.');
    setEvalTarget(null);
    setEvalScore('');
    await loadData();
  };

  // Admin manage defense modal
  const openManageModal = (proposal) => {
    const disc = proposal.discussion || {};
    setManageTarget(proposal);
    setManageForm({
      title_ar: proposal.title_ar || '',
      binome_matricule: proposal.binome_matricule || '',
      binome_name: proposal.binome_name || '',
      jury1_id: disc.jury1_id || proposal.supervisor_id || '',
      jury2_id: disc.jury2_id || '',
      jury3_id: disc.jury3_id || '',
      room_name: disc.room_name || '',
      defense_date: toDatetimeLocal(disc.defense_date),
      score_discussion: disc.score_discussion ?? '',
      decision: disc.decision || proposal.defense_authorized || 'pending',
      admin_valid: Boolean(proposal.admin_valid),
    });
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!manageTarget) return;

    const findProf = (id) => profs.find((p) => p.id === id);
    const j1 = findProf(manageForm.jury1_id);
    const j2 = findProf(manageForm.jury2_id);
    const j3 = findProf(manageForm.jury3_id);
    const discScore =
      manageForm.score_discussion === '' ? null : Number(manageForm.score_discussion);

    const proposalPatch = {
      title_ar: manageForm.title_ar.trim(),
      binome_matricule: manageForm.binome_matricule.trim() || null,
      binome_name: manageForm.binome_name.trim() || null,
      supervisor_id: manageForm.jury1_id || manageTarget.supervisor_id,
      supervisor_name: j1?.full_name || manageTarget.supervisor_name,
      admin_valid: manageForm.admin_valid,
      defense_authorized: manageForm.decision,
    };

    const existingDisc = manageTarget.discussion;
    const avg = existingDisc?.avg_memoire ?? null;
    const finalScore =
      avg != null && discScore != null ? Number((Number(avg) + discScore).toFixed(2)) : null;

    const discPayload = {
      proposal_id: manageTarget.id,
      jury1_id: manageForm.jury1_id || null,
      jury1_name: j1?.full_name || null,
      jury1_grade: j1?.grade || null,
      jury2_id: manageForm.jury2_id || null,
      jury2_name: j2?.full_name || null,
      jury2_grade: j2?.grade || null,
      jury3_id: manageForm.jury3_id || null,
      jury3_name: j3?.full_name || null,
      jury3_grade: j3?.grade || null,
      room_name: manageForm.room_name || null,
      defense_date: manageForm.defense_date ? new Date(manageForm.defense_date).toISOString() : null,
      score_discussion: discScore,
      decision: manageForm.decision,
      academic_year: existingDisc?.academic_year || '2025 / 2026',
    };

    if (demoMode || !supabase) {
      setProposals((prev) =>
        prev.map((p) =>
          p.id === manageTarget.id
            ? {
                ...p,
                ...proposalPatch,
                discussion: {
                  ...existingDisc,
                  ...discPayload,
                  id: existingDisc?.id || `disc-${Date.now()}`,
                  avg_memoire: avg,
                  final_score: finalScore,
                },
              }
            : p
        )
      );
      flash('success', 'تم حفظ بيانات المناقشة واللجنة (الوضع التجريبي).');
      setManageTarget(null);
      return;
    }

    const { error: propErr } = await supabase
      .from('thesis_proposals')
      .update(proposalPatch)
      .eq('id', manageTarget.id);
    if (propErr) return flash('error', propErr.message);

    const { error: discErr } = await supabase
      .from('thesis_discussions')
      .upsert(discPayload, { onConflict: 'proposal_id' });
    if (discErr) return flash('error', discErr.message);

    flash('success', 'تم تحديث بيانات المناقشة وتشكيل اللجنة بنجاح.');
    setManageTarget(null);
    await loadData();
  };

  const handleAddRoom = async (e) => {
    e.preventDefault();
    const name = newRoomName.trim();
    if (!name) return;

    if (demoMode || !supabase) {
      setRooms((prev) => [...prev, { id: Date.now(), name }]);
      setNewRoomName('');
      flash('success', 'تمت إضافة القاعة.');
      return;
    }

    const { error } = await supabase.from('defense_rooms').insert({ name });
    if (error) return flash('error', error.message);
    setNewRoomName('');
    flash('success', 'تمت إضافة القاعة بنجاح.');
    await loadData();
  };

  // Filtered lists
  const supervisedProposals = useMemo(
    () => proposals.filter((p) => p.supervisor_id === profile?.id),
    [proposals, profile]
  );

  const juryProposals = useMemo(
    () =>
      proposals.filter(
        (p) =>
          p.discussion &&
          (p.discussion.jury2_id === profile?.id || p.discussion.jury3_id === profile?.id)
      ),
    [proposals, profile]
  );

  const filteredAdminProposals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return proposals.filter((p) => {
      if (filterDep !== 'ALL' && p.department_code !== filterDep) return false;
      if (filterStatus !== 'ALL' && p.status !== filterStatus) return false;
      if (!q) return true;
      return (
        (p.title_ar || '').toLowerCase().includes(q) ||
        (p.student_name || '').toLowerCase().includes(q) ||
        (p.student_matricule || '').toLowerCase().includes(q) ||
        (p.supervisor_name || '').toLowerCase().includes(q)
      );
    });
  }, [proposals, filterDep, filterStatus, searchQuery]);

  const statsByDep = useMemo(
    () =>
      departments.map((dep) => {
        const items = proposals.filter((p) => p.department_code === dep.code);
        const authorized = items.filter(
          (p) => p.defense_authorized === 'true' || p.discussion?.decision === 'true'
        );
        return {
          ...dep,
          total: items.length,
          authorized: authorized.length,
        };
      }),
    [departments, proposals]
  );

  const availableSpecialties = useMemo(
    () => specialties.filter((s) => s.department_code === departmentCode),
    [specialties, departmentCode]
  );

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>جاري تحميل منصة مناقشات الماستر...</p>
      </div>
    );
  }

  return (
    <div className="memoire-page">
      <div className="card page-header memoire-hero">
        <div>
          <h1>
            <BookOpen size={24} className="inline-icon" /> منصة تسيير مناقشات الماستر
          </h1>
          <p className="muted">
            كلية العلوم الإنسانية — جامعة الجزائر 2 • إيداع المذكرات، تعيين اللجان، التقييم، وطباعة المحضر الرسمي
          </p>
        </div>
        <span className="badge info">
          {role === 'admin' ? 'فضاء الإدارة' : role === 'staff' ? 'فضاء الأستاذ / المشرف' : 'فضاء الطالب'}
        </span>
      </div>

      {notice.text && <div className={`alert ${notice.type}`}>{notice.text}</div>}

      {/* ================= STUDENT SPACE ================= */}
      {role === 'student' && (
        <div className="memoire-grid">
          {!myProposal || editingStudent ? (
            <div className="card section-card">
              <div className="card-header-row">
                <h2>{myProposal ? 'تعديل مقترح المذكرة' : 'إيداع مقترح مذكرة الماستر'}</h2>
                {editingStudent && (
                  <button type="button" className="btn ghost" onClick={() => setEditingStudent(false)}>
                    إلغاء
                  </button>
                )}
              </div>

              <div className="alert info">
                في حالة العمل مع صديق (ثنائية)، يكفي تسجيل المذكرة من طرف طالب واحد فقط مع ذكر بيانات الشريك.
              </div>

              <form onSubmit={handleStudentSubmit} className="memoire-form">
                <label className="field">
                  <span>عنوان المذكرة باللغة العربية *</span>
                  <input
                    type="text"
                    className="input"
                    required
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder="أدخل عنوان المذكرة كاملاً..."
                  />
                </label>

                <label className="field">
                  <span>عنوان المذكرة باللغة الإنجليزية / الفرنسية (اختياري)</span>
                  <input
                    type="text"
                    className="input"
                    dir="ltr"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder="Thesis title in English or French..."
                  />
                </label>

                <div className="form-row-2">
                  <label className="field">
                    <span>القسم</span>
                    <select
                      className="select"
                      value={departmentCode}
                      onChange={(e) => {
                        setDepartmentCode(e.target.value);
                        const first = specialties.find((s) => s.department_code === e.target.value);
                        if (first) setSpecialty(first.name_ar);
                      }}
                    >
                      {departments.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name_ar}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>التخصص</span>
                    <select
                      className="select"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                    >
                      {availableSpecialties.map((s) => (
                        <option key={s.name_fr} value={s.name_ar}>
                          {s.name_ar}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>الأستاذ المشرف *</span>
                  <select
                    className="select"
                    required
                    value={supervisorId}
                    onChange={(e) => setSupervisorId(e.target.value)}
                  >
                    <option value="">-- اختر الأستاذ المشرف --</option>
                    {profs
                      .filter((p) => !p.department_code || p.department_code === departmentCode)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} {p.grade ? `(${p.grade})` : ''}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={hasBinome}
                    onChange={(e) => setHasBinome(e.target.checked)}
                  />
                  <span>العمل ثنائي (مع شريك في المذكرة)</span>
                </label>

                {hasBinome && (
                  <div className="form-row-2">
                    <label className="field">
                      <span>رقم تسجيل الشريك</span>
                      <input
                        type="text"
                        className="input"
                        dir="ltr"
                        value={binomeMatricule}
                        onChange={(e) => setBinomeMatricule(e.target.value)}
                        placeholder="202331233014"
                      />
                    </label>
                    <label className="field">
                      <span>اسم ولقب الشريك</span>
                      <input
                        type="text"
                        className="input"
                        value={binomeName}
                        onChange={(e) => setBinomeName(e.target.value)}
                        placeholder="مثال: أمين بن سالم"
                      />
                    </label>
                  </div>
                )}

                <button type="submit" className="btn primary">
                  {myProposal ? 'حفظ التعديلات' : 'إيداع مقترح المذكرة'}
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="card section-card">
                <div className="card-header-row">
                  <h2>مذكرة الماستر الخاصة بي</h2>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setEditingStudent(true)}
                  >
                    <Edit3 size={15} />
                    <span>تعديل</span>
                  </button>
                </div>

                <h3 className="thesis-title">{myProposal.title_ar}</h3>
                {myProposal.title_en && <p className="muted" dir="ltr">{myProposal.title_en}</p>}

                <div className="meta-pills">
                  <span className={`badge ${myProposal.status === 'accepted' ? 'success' : myProposal.status === 'rejected' ? 'danger' : 'warning'}`}>
                    {myProposal.status === 'accepted' ? <CheckCircle2 size={14} /> : myProposal.status === 'rejected' ? <XCircle size={14} /> : <Clock size={14} />}
                    {PROPOSAL_STATUS_LABELS[myProposal.status]}
                  </span>
                  <span className={`badge ${myProposal.admin_valid ? 'success' : 'neutral'}`}>
                    <ShieldCheck size={14} />
                    {myProposal.admin_valid ? 'مصادقة إدارية' : 'بانتظار المصادقة الإدارية'}
                  </span>
                  {myProposal.correction_done && (
                    <span className="badge info">تم رفع النسخة المصححة</span>
                  )}
                </div>

                <div className="info-list">
                  <div><strong>المشرف:</strong> {myProposal.supervisor_name || '—'}</div>
                  <div><strong>القسم / التخصص:</strong> {getDepartmentName(myProposal.department_code, departments)} — {myProposal.specialty || '—'}</div>
                  {myProposal.binome_name && (
                    <div><strong>الشريك (ثنائية):</strong> {myProposal.binome_name} ({myProposal.binome_matricule})</div>
                  )}
                  <div><strong>ملاحظة المشرف:</strong> {myProposal.response_note || 'قيد المعالجة'}</div>
                </div>

                <div className="pdf-box">
                  <div className="pdf-box-header">
                    <FileText size={18} />
                    <strong>ملف المذكرة (PDF)</strong>
                  </div>
                  {myProposal.pdf_name ? (
                    <div className="pdf-existing">
                      <span>{myProposal.pdf_name}</span>
                      <div className="row-actions">
                        {myProposal.pdf_url && (
                          <a href={myProposal.pdf_url} target="_blank" rel="noreferrer" className="btn secondary sm">
                            عرض
                          </a>
                        )}
                        <button type="button" className="btn danger sm" onClick={handleDeletePdf}>
                          <Trash2 size={14} />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="btn secondary upload-label">
                      <Upload size={16} />
                      <span>رفع ملف المذكرة (PDF)</span>
                      <input type="file" accept="application/pdf" hidden onChange={handlePdfUpload} />
                    </label>
                  )}
                </div>
              </div>

              <div className="card section-card">
                <h2>تفاصيل المناقشة ولجنة التقييم</h2>
                {myProposal.discussion ? (
                  <div className="info-list">
                    <div><Calendar size={15} className="inline-icon" /> <strong>تاريخ المناقشة:</strong> {formatDateTime(myProposal.discussion.defense_date)}</div>
                    <div><MapPin size={15} className="inline-icon" /> <strong>القاعة:</strong> {myProposal.discussion.room_name || 'لم تُحدّد بعد'}</div>
                    <div><Users size={15} className="inline-icon" /> <strong>رئيس اللجنة:</strong> {myProposal.discussion.jury2_name || '—'}</div>
                    <div><Users size={15} className="inline-icon" /> <strong>المشرف (مقرر):</strong> {myProposal.discussion.jury1_name || myProposal.supervisor_name || '—'}</div>
                    <div><Users size={15} className="inline-icon" /> <strong>عضو مناقش:</strong> {myProposal.discussion.jury3_name || '—'}</div>
                    {myProposal.discussion.avg_memoire != null && (
                      <div className="score-highlight">
                        <Award size={18} />
                        <span>معدل المذكرة: <strong>{myProposal.discussion.avg_memoire} / 08</strong></span>
                        {myProposal.discussion.final_score != null && (
                          <span> • النهائي: <strong>{myProposal.discussion.final_score} / 20 ({getMention(myProposal.discussion.final_score)})</strong></span>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="muted">لم يتم تحديد موعد المناقشة وتشكيل اللجنة من طرف الإدارة بعد.</p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= PROFESSOR / STAFF SPACE ================= */}
      {role === 'staff' && (
        <div className="memoire-section">
          <div className="sub-tabs">
            <button
              type="button"
              className={`sub-tab ${profTab === 'supervision' ? 'active' : ''}`}
              onClick={() => setProfTab('supervision')}
            >
              إشرافاتي ({supervisedProposals.length})
            </button>
            <button
              type="button"
              className={`sub-tab ${profTab === 'jury' ? 'active' : ''}`}
              onClick={() => setProfTab('jury')}
            >
              لجان المناقشة والتقييم ({juryProposals.length})
            </button>
          </div>

          {profTab === 'supervision' ? (
            supervisedProposals.length === 0 ? (
              <div className="card empty-state">لا توجد مذكرات تحت إشرافك حالياً.</div>
            ) : (
              <div className="memoire-list">
                {supervisedProposals.map((p) => (
                  <div key={p.id} className="card thesis-card">
                    <div className="card-header-row">
                      <div>
                        <h3>{p.title_ar}</h3>
                        <p className="muted">
                          الطالب: <strong>{p.student_name}</strong> ({p.student_matricule || '—'})
                          {p.binome_name ? ` • الشريك: ${p.binome_name}` : ''}
                        </p>
                      </div>
                      <span className={`badge ${p.status === 'accepted' ? 'success' : p.status === 'rejected' ? 'danger' : 'warning'}`}>
                        {PROPOSAL_STATUS_LABELS[p.status]}
                      </span>
                    </div>

                    <div className="row-actions wrap">
                      <button
                        type="button"
                        className="btn primary sm"
                        onClick={() =>
                          updateProposalField(p.id, { status: 'accepted', response_note: 'مقبول من المشرف' }, 'تم قبول المقترح.')
                        }
                      >
                        <CheckCircle2 size={14} /> موافقة
                      </button>
                      <button
                        type="button"
                        className="btn danger sm"
                        onClick={() => {
                          setRejectTarget(p);
                          setRejectReason(p.response_note === 'قيد المعالجة' ? '' : p.response_note || '');
                        }}
                      >
                        <XCircle size={14} /> رفض مع تبرير
                      </button>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={() =>
                          updateProposalField(
                            p.id,
                            { share_enabled: !p.share_enabled },
                            p.share_enabled ? 'تم إيقاف المشاركة.' : 'تم تفعيل مشاركة المذكرة.'
                          )
                        }
                      >
                        <Share2 size={14} /> {p.share_enabled ? 'إيقاف المشاركة' : 'مشاركة مع اللجنة'}
                      </button>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={() =>
                          updateProposalField(p.id, { correction_done: !p.correction_done }, 'تم تحديث حالة التصحيح.')
                        }
                      >
                        {p.correction_done ? '✓ تم التصحيح' : 'تأكيد التصحيح'}
                      </button>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={() =>
                          updateProposalField(
                            p.id,
                            { defense_authorized: p.defense_authorized === 'true' ? 'false' : 'true' },
                            'تم تحديث الإذن بالمناقشة.'
                          )
                        }
                      >
                        {p.defense_authorized === 'true' ? 'إلغاء الإذن بالمناقشة' : 'السماح بالمناقشة'}
                      </button>
                      {p.pdf_url && (
                        <a href={p.pdf_url} target="_blank" rel="noreferrer" className="btn ghost sm">
                          <FileText size={14} /> عرض PDF
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : juryProposals.length === 0 ? (
            <div className="card empty-state">لست معيّناً في أي لجنة مناقشة حالياً.</div>
          ) : (
            <div className="memoire-list">
              {juryProposals.map((p) => {
                const isPresident = p.discussion?.jury2_id === profile?.id;
                const myScore = isPresident ? p.discussion?.score_j2 : p.discussion?.score_j3;
                return (
                  <div key={p.id} className="card thesis-card">
                    <div className="card-header-row">
                      <div>
                        <h3>{p.title_ar}</h3>
                        <p className="muted">
                          {p.student_name} • صفتك: <strong>{isPresident ? 'رئيس اللجنة' : 'عضو مناقش'}</strong>
                        </p>
                      </div>
                      <span className="badge info">
                        تقييمك: {myScore != null ? `${myScore} / 08` : 'لم يُقيّم'}
                      </span>
                    </div>

                    <div className="info-inline">
                      <span><Calendar size={14} className="inline-icon" /> {formatDateTime(p.discussion?.defense_date)}</span>
                      <span><MapPin size={14} className="inline-icon" /> {p.discussion?.room_name || '—'}</span>
                      <span><Award size={14} className="inline-icon" /> معدل المذكرة: {p.discussion?.avg_memoire ?? '—'} / 08</span>
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn primary sm"
                        onClick={() => {
                          setEvalTarget(p);
                          setEvalScore(myScore ?? '');
                        }}
                      >
                        <Award size={14} /> إدخال / تعديل التقييم (/08)
                      </button>
                      {p.pdf_url && (
                        <a href={p.pdf_url} target="_blank" rel="noreferrer" className="btn secondary sm">
                          <FileText size={14} /> تحميل المذكرة
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= ADMIN SPACE ================= */}
      {role === 'admin' && (
        <div className="memoire-section">
          <div className="stats-grid">
            {statsByDep.map((s) => {
              const pct = s.total ? Math.round((s.authorized / s.total) * 100) : 0;
              return (
                <div key={s.code} className="card stat-card">
                  <div className="stat-top">
                    <strong>{s.name_ar}</strong>
                    <span className="badge neutral">{s.code}</span>
                  </div>
                  <div className="stat-numbers">
                    <span><strong>{s.total}</strong> مقترح</span>
                    <span className="stat-ok"><strong>{s.authorized}</strong> مبرمج للمناقشة</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-bar" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card toolbar-card">
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="text"
                className="input"
                placeholder="بحث بالطالب، رقم التسجيل، العنوان أو المشرف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select className="select" value={filterDep} onChange={(e) => setFilterDep(e.target.value)}>
              <option value="ALL">كل الأقسام</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name_ar}
                </option>
              ))}
            </select>

            <select className="select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="ALL">كل الحالات</option>
              <option value="pending">قيد المعالجة</option>
              <option value="accepted">مقبول</option>
              <option value="rejected">مرفوض</option>
            </select>
          </div>

          <div className="card table-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>الطالب / الثنائية</th>
                    <th>القسم</th>
                    <th>عنوان المذكرة</th>
                    <th>المشرف</th>
                    <th>الحالة</th>
                    <th>القاعة والموعد</th>
                    <th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdminProposals.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-cell">لا توجد نتائج مطابقة.</td>
                    </tr>
                  ) : (
                    filteredAdminProposals.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.student_name}</strong>
                          <div className="cell-sub" dir="ltr">{p.student_matricule || '—'}</div>
                          {p.binome_name && <div className="cell-sub">+ {p.binome_name}</div>}
                        </td>
                        <td>{p.department_code || '—'}</td>
                        <td className="title-cell">{p.title_ar}</td>
                        <td>{p.supervisor_name || '—'}</td>
                        <td>
                          <span className={`badge ${p.status === 'accepted' ? 'success' : p.status === 'rejected' ? 'danger' : 'warning'}`}>
                            {PROPOSAL_STATUS_LABELS[p.status]}
                          </span>
                          {p.admin_valid && <div className="cell-sub ok">✓ مصادق إدارياً</div>}
                        </td>
                        <td>
                          <div>{p.discussion?.room_name || '—'}</div>
                          <div className="cell-sub">{formatDateTime(p.discussion?.defense_date)}</div>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={() => openManageModal(p)}
                              title="تعيين اللجنة والقاعة"
                            >
                              <Edit3 size={14} /> تسيير
                            </button>
                            <button
                              type="button"
                              className="btn primary sm"
                              onClick={() => setPvTarget(p)}
                              title="طباعة محضر المناقشة"
                            >
                              <Printer size={14} /> المحضر
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card section-card">
            <h3>إدارة قاعات المناقشة</h3>
            <form onSubmit={handleAddRoom} className="room-form">
              <input
                type="text"
                className="input"
                placeholder="اسم قاعة جديدة..."
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
              />
              <button type="submit" className="btn secondary">
                <Plus size={16} /> إضافة قاعة
              </button>
            </form>
            <div className="meta-pills">
              {rooms.map((r) => (
                <span key={r.id || r.name} className="badge neutral">
                  <MapPin size={13} /> {r.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <div className="modal-backdrop" onClick={() => setRejectTarget(null)}>
          <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header-row">
              <h3>رفض مقترح المذكرة</h3>
              <button type="button" className="icon-btn" onClick={() => setRejectTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <label className="field">
              <span>مبرّر الرفض</span>
              <textarea
                className="textarea"
                rows={4}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="اكتب سبب الرفض أو التعديلات المطلوبة..."
              />
            </label>
            <div className="row-actions end">
              <button type="button" className="btn ghost" onClick={() => setRejectTarget(null)}>إلغاء</button>
              <button type="button" className="btn danger" onClick={handleConfirmReject}>تأكيد الرفض</button>
            </div>
          </div>
        </div>
      )}

      {/* Jury evaluation modal */}
      {evalTarget && (
        <div className="modal-backdrop" onClick={() => setEvalTarget(null)}>
          <form className="card modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveEvaluation}>
            <div className="card-header-row">
              <h3>تقييم مذكرة الماستر</h3>
              <button type="button" className="icon-btn" onClick={() => setEvalTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="muted">{evalTarget.title_ar}</p>
            <label className="field">
              <span>العلامة من 08</span>
              <input
                type="number"
                step="0.25"
                min="0"
                max="8"
                required
                className="input"
                dir="ltr"
                value={evalScore}
                onChange={(e) => setEvalScore(e.target.value)}
              />
            </label>
            <div className="row-actions end">
              <button type="button" className="btn ghost" onClick={() => setEvalTarget(null)}>إلغاء</button>
              <button type="submit" className="btn primary">حفظ التقييم</button>
            </div>
          </form>
        </div>
      )}

      {/* Admin manage defense modal */}
      {manageTarget && (
        <div className="modal-backdrop" onClick={() => setManageTarget(null)}>
          <form className="card modal-card wide" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveManage}>
            <div className="card-header-row">
              <h3>تسيير المناقشة وتشكيل اللجنة</h3>
              <button type="button" className="icon-btn" onClick={() => setManageTarget(null)}>
                <X size={18} />
              </button>
            </div>

            <label className="field">
              <span>عنوان المذكرة</span>
              <input
                type="text"
                className="input"
                required
                value={manageForm.title_ar}
                onChange={(e) => setManageForm((f) => ({ ...f, title_ar: e.target.value }))}
              />
            </label>

            <div className="form-row-2">
              <label className="field">
                <span>اسم الشريك (ثنائية)</span>
                <input
                  type="text"
                  className="input"
                  value={manageForm.binome_name}
                  onChange={(e) => setManageForm((f) => ({ ...f, binome_name: e.target.value }))}
                />
              </label>
              <label className="field">
                <span>رقم تسجيل الشريك</span>
                <input
                  type="text"
                  className="input"
                  dir="ltr"
                  value={manageForm.binome_matricule}
                  onChange={(e) => setManageForm((f) => ({ ...f, binome_matricule: e.target.value }))}
                />
              </label>
            </div>

            <div className="form-row-3">
              <label className="field">
                <span>المشرف (مقرراً)</span>
                <select
                  className="select"
                  value={manageForm.jury1_id}
                  onChange={(e) => setManageForm((f) => ({ ...f, jury1_id: e.target.value }))}
                >
                  <option value="">-- اختر --</option>
                  {profs.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>رئيس اللجنة</span>
                <select
                  className="select"
                  value={manageForm.jury2_id}
                  onChange={(e) => setManageForm((f) => ({ ...f, jury2_id: e.target.value }))}
                >
                  <option value="">-- اختر --</option>
                  {profs.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>عضو مناقش</span>
                <select
                  className="select"
                  value={manageForm.jury3_id}
                  onChange={(e) => setManageForm((f) => ({ ...f, jury3_id: e.target.value }))}
                >
                  <option value="">-- اختر --</option>
                  {profs.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row-2">
              <label className="field">
                <span>القاعة</span>
                <select
                  className="select"
                  value={manageForm.room_name}
                  onChange={(e) => setManageForm((f) => ({ ...f, room_name: e.target.value }))}
                >
                  <option value="">-- اختر القاعة --</option>
                  {rooms.map((r) => (
                    <option key={r.id || r.name} value={r.name}>{r.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>تاريخ وتوقيت المناقشة</span>
                <input
                  type="datetime-local"
                  className="input"
                  dir="ltr"
                  value={manageForm.defense_date}
                  onChange={(e) => setManageForm((f) => ({ ...f, defense_date: e.target.value }))}
                />
              </label>
            </div>

            <div className="form-row-2">
              <label className="field">
                <span>علامة المناقشة (من 12)</span>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="12"
                  className="input"
                  dir="ltr"
                  value={manageForm.score_discussion}
                  onChange={(e) => setManageForm((f) => ({ ...f, score_discussion: e.target.value }))}
                />
              </label>
              <label className="field">
                <span>قرار المناقشة</span>
                <select
                  className="select"
                  value={manageForm.decision}
                  onChange={(e) => setManageForm((f) => ({ ...f, decision: e.target.value }))}
                >
                  <option value="pending">قيد الانتظار</option>
                  <option value="true">مسموح / مقبول</option>
                  <option value="false">مؤجل / مرفوض</option>
                </select>
              </label>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={manageForm.admin_valid}
                onChange={(e) => setManageForm((f) => ({ ...f, admin_valid: e.target.checked }))}
              />
              <span>مصادقة إدارية نهائية (admin_valid)</span>
            </label>

            <div className="row-actions end">
              <button type="button" className="btn ghost" onClick={() => setManageTarget(null)}>إلغاء</button>
              <button type="submit" className="btn primary">حفظ التغييرات</button>
            </div>
          </form>
        </div>
      )}

      {/* Printable official PV modal */}
      <PvPrintModal proposal={pvTarget} departments={departments} onClose={() => setPvTarget(null)} />
    </div>
  );
}
