import { Download, Lock, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import {
  assignTreeWithSwap,
  parseRosterImport,
  serializeRosterExport,
  validateRoster,
} from '../game/matchLogic';
import {
  BUNDLED_IMAGES_BY_FILENAME,
  createDefaultRoster,
  DEFAULT_BADGE_LOGO_URL,
} from '../game/sampleRoster';
import { RosterConfig, TeacherEntry, TreeEntry } from '../game/types';
import {
  normalizeAssetPath,
  sanitizePlainText,
  validateCustomImageUrl,
} from '../utils/assetPaths';
import { readImageFileAsDataUrl } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

interface ManageTeachersModalProps {
  isOpen: boolean;
  roster: RosterConfig;
  onClose: () => void;
  onSave: (nextRoster: RosterConfig) => void;
  onLockHost: () => void;
}

type ModalTab = 'teachers' | 'trees';

export function ManageTeachersModal({
  isOpen,
  roster,
  onClose,
  onSave,
  onLockHost,
}: ManageTeachersModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('teachers');
  const [teachers, setTeachers] = useState<TeacherEntry[]>([]);
  const [trees, setTrees] = useState<TreeEntry[]>([]);
  const [badgeLogoUrl, setBadgeLogoUrl] = useState(DEFAULT_BADGE_LOGO_URL);
  const [seasonTitle, setSeasonTitle] = useState('Ceroc Christmas Party Game');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTeachers(roster.teachers.map((t) => ({ ...t })));
      setTrees(roster.trees.map((tr) => ({ ...tr })));
      setBadgeLogoUrl(roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL);
      setSeasonTitle(roster.seasonTitle || 'Ceroc Christmas Party Game');
      setErrorMsg(null);
      setStatusMsg(null);
      setActiveTab('teachers');
    }
  }, [isOpen, roster]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTeacherField = (
    teacherId: string,
    field: 'name' | 'photoUrl' | 'funFact',
    value: string,
  ) => {
    setTeachers((prev) =>
      prev.map((t) => (t.id === teacherId ? { ...t, [field]: value } : t)),
    );
    setErrorMsg(null);
  };

  const handleAssignTree = (teacherId: string, newTreeId: string) => {
    setTeachers((prev) => assignTreeWithSwap(prev, teacherId, newTreeId));
    setErrorMsg(null);
  };

  const handleTeacherPhotoUpload = async (
    teacherId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, { maxDimension: 900 });
      handleTeacherField(teacherId, 'photoUrl', dataUrl);
    } catch {
      setErrorMsg('Could not read that teacher photo. Try a different image.');
    }
  };

  const handleTreeField = (
    treeId: string,
    field: 'label' | 'photoUrl',
    value: string,
  ) => {
    setTrees((prev) =>
      prev.map((tr) => (tr.id === treeId ? { ...tr, [field]: value } : tr)),
    );
    setErrorMsg(null);
  };

  const handleTreePhotoUpload = async (
    treeId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, { maxDimension: 900 });
      handleTreeField(treeId, 'photoUrl', dataUrl);
    } catch {
      setErrorMsg('Could not read that tree photo. Try a different image.');
    }
  };

  const handleBadgeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, {
        maxDimension: 400,
        preserveTransparency: true,
      });
      setBadgeLogoUrl(dataUrl);
    } catch {
      setErrorMsg('Could not load that logo image.');
    }
  };

  const handleAddTeacherPair = () => {
    const suffix = `${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
    const nextNumber = trees.length + 1;
    const newTreeId = `tree-${suffix}-${nextNumber}`;
    const newTeacherId = `teacher-${suffix}-${nextNumber}`;

    setTrees((prev) => [
      ...prev,
      {
        id: newTreeId,
        label: `Tree ${nextNumber}`,
        photoUrl: '',
      },
    ]);
    setTeachers((prev) => [
      ...prev,
      {
        id: newTeacherId,
        name: `Teacher ${teachers.length + 1}`,
        photoUrl: '',
        assignedTreeId: newTreeId,
        funFact: '',
      },
    ]);
    setErrorMsg(null);
  };

  const handleRemoveTeacher = (teacherId: string) => {
    if (teachers.length <= 1) {
      setErrorMsg('Keep at least 1 teacher and Christmas tree pair to play.');
      return;
    }
    const target = teachers.find((t) => t.id === teacherId);
    const nextTeachers = teachers.filter((t) => t.id !== teacherId);
    setTeachers(nextTeachers);
    if (target && trees.length > nextTeachers.length) {
      const stillUsed = nextTeachers.some((t) => t.assignedTreeId === target.assignedTreeId);
      if (!stillUsed) {
        setTrees((prev) => prev.filter((tr) => tr.id !== target.assignedTreeId));
      }
    }
    setErrorMsg(null);
  };

  const handleAddTree = () => {
    const nextNumber = trees.length + 1;
    setTrees((prev) => [
      ...prev,
      {
        id: `tree-${Date.now().toString().slice(-5)}-${nextNumber}`,
        label: `Tree ${nextNumber}`,
        photoUrl: '',
      },
    ]);
  };

  const handleRemoveTree = (treeId: string) => {
    const assignedTo = teachers.find((t) => t.assignedTreeId === treeId);
    if (assignedTo) {
      setErrorMsg(
        `${assignedTo.name} is currently assigned to this tree. Reassign them first before deleting it.`,
      );
      return;
    }
    if (trees.length <= teachers.length) {
      setErrorMsg('You need at least one Christmas tree per teacher.');
      return;
    }
    setTrees((prev) => prev.filter((tr) => tr.id !== treeId));
    setErrorMsg(null);
  };

  const handleResetToDefault = () => {
    const sample = createDefaultRoster();
    setTeachers(sample.teachers);
    setTrees(sample.trees);
    setBadgeLogoUrl(sample.badgeLogoUrl);
    setSeasonTitle(sample.seasonTitle || 'Ceroc Christmas Party Game');
    setErrorMsg(null);
    setStatusMsg('Restored default 6-pair Ceroc Christmas lineup.');
  };

  const buildValidatedRoster = (): { roster?: RosterConfig; error?: string } => {
    const cleanedTeachers: TeacherEntry[] = [];
    for (const t of teachers) {
      const urlCheck = validateCustomImageUrl(t.photoUrl);
      if (!urlCheck.valid) {
        return {
          error: `${sanitizePlainText(t.name) || 'Teacher'}: ${urlCheck.error}`,
        };
      }
      cleanedTeachers.push({
        ...t,
        name: sanitizePlainText(t.name),
        funFact: sanitizePlainText(t.funFact || '') || undefined,
        photoUrl: normalizeAssetPath(urlCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME),
      });
    }

    const cleanedTrees: TreeEntry[] = [];
    for (const tr of trees) {
      const urlCheck = validateCustomImageUrl(tr.photoUrl);
      if (!urlCheck.valid) {
        return {
          error: `${sanitizePlainText(tr.label) || 'Tree'}: ${urlCheck.error}`,
        };
      }
      cleanedTrees.push({
        ...tr,
        label: sanitizePlainText(tr.label) || 'Christmas tree',
        photoUrl: normalizeAssetPath(urlCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME),
      });
    }

    const badgeCheck = validateCustomImageUrl(badgeLogoUrl);
    if (!badgeCheck.valid) {
      return { error: `Header logo: ${badgeCheck.error}` };
    }

    const check = validateRoster(cleanedTeachers, cleanedTrees);
    if (!check.valid) {
      return { error: check.errors[0] };
    }

    return {
      roster: {
        teachers: cleanedTeachers,
        trees: cleanedTrees,
        badgeLogoUrl:
          normalizeAssetPath(badgeCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME) ||
          DEFAULT_BADGE_LOGO_URL,
        seasonTitle: sanitizePlainText(seasonTitle) || 'Ceroc Christmas Party Game',
      },
    };
  };

  const handleExportRosterJson = () => {
    const result = buildValidatedRoster();
    if (!result.roster) {
      setErrorMsg(result.error || 'Could not validate roster.');
      return;
    }

    const payload = serializeRosterExport(result.roster);

    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ceroc-christmas-trees-roster.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setErrorMsg(null);
    setStatusMsg('Exported roster JSON file for future seasons.');
  };

  const handleImportRosterJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseRosterImport(text, BUNDLED_IMAGES_BY_FILENAME);
      if (!result.roster) {
        setErrorMsg(result.error || 'Could not import that roster file.');
        return;
      }
      setTeachers(result.roster.teachers);
      setTrees(result.roster.trees);
      setBadgeLogoUrl(result.roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL);
      setSeasonTitle(result.roster.seasonTitle || 'Ceroc Christmas Party Game');
      setErrorMsg(null);
      setStatusMsg(
        `Imported ${result.roster.teachers.length} teacher & tree pairs. Click Save & play to apply.`,
      );
    } catch {
      setErrorMsg('Could not read the selected roster JSON file.');
    }
  };

  const handleSave = () => {
    const result = buildValidatedRoster();
    if (!result.roster) {
      setErrorMsg(result.error || 'Could not validate roster.');
      return;
    }

    onSave(result.roster);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-teachers-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#141418] border border-white/15 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <h2
              id="manage-teachers-title"
              className="font-display text-3xl uppercase leading-none text-white"
            >
              Manage Teachers &amp; Photos
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              Session-only edits using plain text and https:// image links—no personal data is stored on any server.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manage teachers"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/10 bg-[#101014] flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-black/60 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('teachers')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'teachers'
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Teachers &amp; Pairs ({teachers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trees')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'trees'
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Trees &amp; Ceroc Badge ({trees.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-[#FFA956] px-3 py-2 min-h-[40px] rounded-lg hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset to default
            </button>
            <button
              type="button"
              onClick={onLockHost}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white px-3 py-2 min-h-[40px] rounded-lg hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Lock host view
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg bg-[#D6336C]/20 border border-[#D6336C] px-4 py-3 text-sm font-medium text-white"
            >
              {errorMsg}
            </div>
          )}
          {statusMsg && !errorMsg && (
            <div
              role="status"
              className="rounded-lg bg-[#1F1A15] border border-[#F87B03]/60 px-4 py-3 text-sm font-medium text-[#FFA956]"
            >
              {statusMsg}
            </div>
          )}

          {activeTab === 'teachers' ? (
            <>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <p className="text-xs sm:text-sm text-neutral-300">
                  Portraits use top-aligned framing so faces and heads are never clipped.
                </p>
                <button
                  type="button"
                  onClick={handleAddTeacherPair}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add pair
                </button>
              </div>

              <div className="space-y-4">
                {teachers.map((teacher, index) => {
                  const assignedTree = trees.find((tr) => tr.id === teacher.assignedTreeId);
                  return (
                    <div
                      key={teacher.id}
                      className="rounded-xl bg-[#1A1A20] border border-white/10 p-4 grid grid-cols-1 md:grid-cols-[96px_1fr_96px] gap-4 items-start"
                    >
                      {/* Teacher Portrait Preview */}
                      <div className="w-24 h-28 rounded-lg overflow-hidden bg-black mx-auto md:mx-0 shrink-0">
                        <ResilientImage
                          src={teacher.photoUrl}
                          alt={teacher.name || `Teacher ${index + 1}`}
                          fallbackLabel={teacher.name || `Teacher ${index + 1}`}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>

                      {/* Inputs */}
                      <div className="space-y-3 min-w-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`teacher-name-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Teacher name
                            </label>
                            <input
                              id={`teacher-name-${teacher.id}`}
                              type="text"
                              value={teacher.name}
                              onChange={(e) =>
                                handleTeacherField(teacher.id, 'name', e.target.value)
                              }
                              placeholder="e.g. Sophie Bennett"
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`teacher-tree-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Assigned Christmas tree
                            </label>
                            <select
                              id={`teacher-tree-${teacher.id}`}
                              value={teacher.assignedTreeId}
                              onChange={(e) =>
                                handleAssignTree(teacher.id, e.target.value)
                              }
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            >
                              {trees.map((tr) => {
                                const currentOwner = teachers.find(
                                  (other) =>
                                    other.id !== teacher.id &&
                                    other.assignedTreeId === tr.id,
                                );
                                return (
                                  <option key={tr.id} value={tr.id}>
                                    {tr.label}
                                    {currentOwner ? ` (swap with ${currentOwner.name})` : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-end">
                          <div>
                            <label
                              htmlFor={`teacher-url-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Portrait image URL (https:// only)
                            </label>
                            <input
                              id={`teacher-url-${teacher.id}`}
                              type="url"
                              value={teacher.photoUrl.startsWith('data:') ? '' : teacher.photoUrl}
                              onChange={(e) =>
                                handleTeacherField(teacher.id, 'photoUrl', e.target.value)
                              }
                              placeholder={
                                teacher.photoUrl.startsWith('data:')
                                  ? 'Uploaded photo ready'
                                  : 'Paste https:// image URL or upload'
                              }
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload portrait
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleTeacherPhotoUpload(teacher.id, e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveTeacher(teacher.id)}
                              aria-label={`Remove ${teacher.name || 'teacher'}`}
                              className="h-10 w-10 flex items-center justify-center rounded-lg bg-white/5 hover:bg-[#D6336C]/25 text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`teacher-fact-${teacher.id}`}
                            className="block text-xs font-semibold text-neutral-300 mb-1"
                          >
                            Festive hint / fun fact (unlocked when matched)
                          </label>
                          <input
                            id={`teacher-fact-${teacher.id}`}
                            type="text"
                            value={teacher.funFact || ''}
                            onChange={(e) =>
                              handleTeacherField(teacher.id, 'funFact', e.target.value)
                            }
                            placeholder="Optional ornament clue or festive note..."
                            className="w-full h-9 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                          />
                        </div>

                        {assignedTree && (
                          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-neutral-300">
                              Matched tree photo:{' '}
                              <strong className="text-[#FFA956]">{assignedTree.label}</strong>
                            </span>
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                aria-label={`Tree URL for ${assignedTree.label}`}
                                type="url"
                                value={
                                  assignedTree.photoUrl.startsWith('data:')
                                    ? ''
                                    : assignedTree.photoUrl
                                }
                                onChange={(e) =>
                                  handleTreeField(assignedTree.id, 'photoUrl', e.target.value)
                                }
                                placeholder={
                                  assignedTree.photoUrl.startsWith('data:')
                                    ? 'Uploaded tree photo ready'
                                    : 'Tree image URL'
                                }
                                className="h-8 w-44 px-2.5 rounded-md bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                              />
                              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors">
                                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                Upload tree
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleTreePhotoUpload(assignedTree.id, e)}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Assigned Tree Thumbnail */}
                      <div className="hidden md:block w-24 h-28 rounded-lg overflow-hidden bg-black shrink-0">
                        {assignedTree ? (
                          <ResilientImage
                            src={assignedTree.photoUrl}
                            alt={assignedTree.label}
                            fallbackLabel={assignedTree.label}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {/* Season & Backup Tools (Host Longevity) */}
              <div className="rounded-xl bg-[#1A1A20] border border-white/10 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-white">
                      Season Backup &amp; Event Label
                    </h3>
                    <p className="text-xs text-neutral-300 mt-0.5">
                      Save your lineup as a JSON file to reload in future Christmas seasons.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportRosterJson}
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FFA956]" aria-hidden="true" />
                      Export JSON
                    </button>
                    <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5 text-[#FFA956]" aria-hidden="true" />
                      Import JSON
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleImportRosterJson}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="season-title-input"
                    className="block text-xs font-semibold text-neutral-300 mb-1"
                  >
                    Footer event label
                  </label>
                  <input
                    id="season-title-input"
                    type="text"
                    value={seasonTitle}
                    onChange={(e) => setSeasonTitle(e.target.value)}
                    placeholder="e.g. Ceroc Christmas Party 2026"
                    className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#F87B03]"
                  />
                </div>
              </div>

              {/* Header Ceroc Logo Section */}
              <div className="rounded-xl bg-[#1A1A20] border border-white/10 p-4 space-y-3">
                <h3 className="font-display text-2xl uppercase text-white">
                  Header Ceroc Logo
                </h3>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#0B0B0D] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                    <ResilientImage
                      src={badgeLogoUrl || DEFAULT_BADGE_LOGO_URL}
                      alt="Ceroc logo preview"
                      fallbackLabel="Ceroc"
                      width={625}
                      height={696}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label
                      htmlFor="badge-logo-url"
                      className="block text-xs font-semibold text-neutral-300"
                    >
                      Approved logo image URL (rendered without stretching or recolouring)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="badge-logo-url"
                        type="url"
                        value={badgeLogoUrl.startsWith('data:') ? '' : badgeLogoUrl}
                        onChange={(e) => setBadgeLogoUrl(e.target.value)}
                        placeholder={
                          badgeLogoUrl.startsWith('data:')
                            ? 'Uploaded logo ready'
                            : 'Paste logo URL or upload'
                        }
                        className="flex-1 min-w-[200px] h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                      />
                      <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Upload logo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleBadgeUpload}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setBadgeLogoUrl(DEFAULT_BADGE_LOGO_URL)}
                        className="h-10 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                      >
                        Use default
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Christmas Trees List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-2xl uppercase text-white">
                    Christmas Tree Photos
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddTree}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add tree
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {trees.map((tree) => {
                    const assignedTeacher = teachers.find(
                      (t) => t.assignedTreeId === tree.id,
                    );
                    return (
                      <div
                        key={tree.id}
                        className="rounded-xl bg-[#1A1A20] border border-white/10 p-3.5 flex gap-3.5 items-start"
                      >
                        <div className="w-20 h-24 rounded-lg overflow-hidden bg-black shrink-0">
                          <ResilientImage
                            src={tree.photoUrl}
                            alt={tree.label}
                            fallbackLabel={tree.label}
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <label
                              htmlFor={`tree-label-${tree.id}`}
                              className="block text-[11px] font-semibold text-neutral-300 mb-1"
                            >
                              Card label
                            </label>
                            <input
                              id={`tree-label-${tree.id}`}
                              type="text"
                              value={tree.label}
                              onChange={(e) =>
                                handleTreeField(tree.id, 'label', e.target.value)
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`tree-url-${tree.id}`}
                              className="block text-[11px] font-semibold text-neutral-300 mb-1"
                            >
                              Tree image URL
                            </label>
                            <input
                              id={`tree-url-${tree.id}`}
                              type="url"
                              value={tree.photoUrl.startsWith('data:') ? '' : tree.photoUrl}
                              onChange={(e) =>
                                handleTreeField(tree.id, 'photoUrl', e.target.value)
                              }
                              placeholder={
                                tree.photoUrl.startsWith('data:')
                                  ? 'Uploaded photo ready'
                                  : 'Paste URL or upload'
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>
                          {!assignedTeacher && (
                            <p className="text-[11px] text-[#FFA956]">
                              Unassigned — link to a teacher to include in rounds
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-0.5">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleTreePhotoUpload(tree.id, e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveTree(tree.id)}
                              aria-label={`Delete ${tree.label}`}
                              className="p-1.5 rounded-md bg-white/5 hover:bg-[#D6336C]/25 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-white/10 bg-[#101014]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Save &amp; play
          </button>
        </div>
      </div>
    </div>
  );
}
